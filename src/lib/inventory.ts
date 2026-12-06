import type { Prisma } from '@prisma/client';

const RESERVED_STATUSES = new Set(['PENDING', 'CONFIRMED', 'PROCESSING', 'PACKED', 'DISPATCHED', 'SHIPPED', 'OUT_FOR_DELIVERY']);

type Tx = any;

export function isReservedStatus(order: any) {
  const payment = String(order?.paymentStatus ?? order?.payment_status ?? '').toUpperCase();
  const shipping = String(order?.shippingStatus ?? order?.status ?? '').toUpperCase();
  if (payment === 'CANCELLED' || payment === 'REFUNDED' || payment === 'FAILED') return false;
  return RESERVED_STATUSES.has(shipping);
}

export async function getInventorySnapshot(tx: Tx, productId: string, excludeOrderId?: string) {
  const product = await tx.product.findUnique({ where: { id: productId } });
  const total = Math.max(0, Number(product?.stockQuantity ?? 0));
  const orders = await tx.order.findMany({ include: { orderItems: true } });

  let reserved = 0;
  let sold = 0;
  for (const order of orders) {
    if (excludeOrderId && order.id === excludeOrderId) continue;
    const shipping = String(order.shippingStatus ?? order.status ?? '').toUpperCase();
    const payment = String(order.paymentStatus ?? order.payment_status ?? '').toUpperCase();
    for (const item of order.orderItems || order.items || []) {
      if (item.productId !== productId) continue;
      const quantity = Number(item.quantity || 0);
      if (isReservedStatus(order)) reserved += quantity;
      if (shipping === 'DELIVERED' && payment !== 'REFUNDED' && payment !== 'PARTIALLY_REFUNDED') sold += quantity;
    }
  }

  const movements = await tx.inventoryMovement.findMany({
    where: { productId, movementType: 'REFUND_NO_RETURN' },
  });
  const refundNoReturn = movements.reduce((sum: number, movement: any) => sum + Number(movement.quantity || 0), 0);
  const available = Math.max(0, total - reserved - sold - refundNoReturn);
  return { total, reserved, sold, refundNoReturn, available };
}

export async function reserveOrderItems(tx: Tx, orderId: string) {
  const order = await tx.order.findUnique({ where: { id: orderId }, include: { orderItems: true } });
  if (!order) throw new Error('Order not found');

  for (const item of order.orderItems || []) {
    if (!item.productId) continue;
    const snapshot = await getInventorySnapshot(tx, item.productId, orderId);
    if (snapshot.available < Number(item.quantity || 0)) {
      throw new Error(`Sorry, "${item.productName}" is currently out of stock`);
    }
    await createIdempotentMovement(tx, {
      productId: item.productId,
      movementType: 'RESERVE',
      quantity: Number(item.quantity),
      referenceId: orderId,
      previousStock: snapshot.available,
      newStock: snapshot.available,
      idempotencyKey: `reserve:${orderId}:${item.id}`,
      note: `Reserved for order ${order.orderNumber}`,
    });
  }
}

export async function recordStatusSale(tx: Tx, orderId: string) {
  const order = await tx.order.findUnique({ where: { id: orderId }, include: { orderItems: true } });
  if (!order) return;
  for (const item of order.orderItems || []) {
    if (!item.productId) continue;
    await createIdempotentMovement(tx, {
      productId: item.productId,
      movementType: 'SALE',
      quantity: Number(item.quantity),
      referenceId: orderId,
      idempotencyKey: `sale:${orderId}:${item.id}`,
      note: `Sale recorded for delivered order ${order.orderNumber}`,
    });
  }
}

export async function recordStatusRelease(tx: Tx, orderId: string, movementType: 'CANCELLATION' | 'RELEASE', note: string) {
  const order = await tx.order.findUnique({ where: { id: orderId }, include: { orderItems: true } });
  if (!order) return;
  for (const item of order.orderItems || []) {
    if (!item.productId) continue;
    await createIdempotentMovement(tx, {
      productId: item.productId,
      movementType,
      quantity: Number(item.quantity),
      referenceId: orderId,
      idempotencyKey: `${movementType.toLowerCase()}:${orderId}:${item.id}`,
      note,
    });
  }
}

export async function recordRefundInventory(tx: Tx, orderId: string, returnedQuantities: Map<string, number>) {
  const order = await tx.order.findUnique({ where: { id: orderId }, include: { orderItems: true } });
  if (!order) return;
  for (const item of order.orderItems || []) {
    if (!item.productId) continue;
    const quantity = Number(item.quantity || 0);
    const returned = Math.min(quantity, Math.max(0, returnedQuantities.get(item.productId) ?? 0));
    const noReturn = quantity - returned;

    if (returned > 0) {
      await createIdempotentMovement(tx, {
        productId: item.productId,
        movementType: 'RETURN',
        quantity: returned,
        referenceId: orderId,
        idempotencyKey: `return:${orderId}:${item.id}`,
        note: `Physical return received for refunded order ${order.orderNumber}`,
      });
    }
    if (noReturn > 0) {
      await createIdempotentMovement(tx, {
        productId: item.productId,
        movementType: 'REFUND_NO_RETURN',
        quantity: noReturn,
        referenceId: orderId,
        idempotencyKey: `refund-no-return:${orderId}:${item.id}`,
        note: `Refund recorded without physical return for order ${order.orderNumber}`,
      });
    }
  }
}

async function createIdempotentMovement(tx: Tx, data: any) {
  const existing = await tx.inventoryMovement.findFirst({
    where: { idempotencyKey: data.idempotencyKey },
  });
  if (existing) return existing;
  return tx.inventoryMovement.create({ data });
}
