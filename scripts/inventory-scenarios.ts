import { prisma } from '../src/lib/prisma';
import { getInventorySnapshot, reserveOrderItems, recordStatusSale, recordStatusRelease, recordRefundInventory } from '../src/lib/inventory';

async function run() {
  await prisma.$transaction(async (tx: any) => {
    const suffix = Date.now();
    const product = await tx.product.create({
      data: {
        name: `Inventory Scenario ${suffix}`,
        slug: `inventory-scenario-${suffix}`,
        sku: `INV-${suffix}`,
        price: 100,
        stockQuantity: 10,
      },
    });

    await tx.inventoryMovement.create({
      data: {
        productId: product.id,
        movementType: 'PURCHASE',
        quantity: 10,
        previousStock: 0,
        newStock: 10,
        idempotencyKey: `test-purchase:${product.id}`,
      },
    });

    const createOrder = async (quantity: number) => tx.order.create({
      data: {
        orderNumber: `TEST-${suffix}-${Math.random().toString(36).slice(2, 8)}`,
        customerName: 'Inventory Test',
        customerEmail: `inventory-${suffix}@example.com`,
        customerPhone: '9999999999',
        shippingAddress: { test: true },
        subtotal: quantity * 100,
        totalAmount: quantity * 100,
        paymentMethod: 'COD',
        paymentStatus: 'PENDING',
        shippingStatus: 'PROCESSING',
        orderItems: { create: [{ productId: product.id, productName: product.name, productSku: product.sku, quantity, unitPrice: 100, totalPrice: quantity * 100 }] },
      },
      include: { orderItems: true },
    });

    const assert = (name: string, actual: unknown, expected: unknown) => {
      if (JSON.stringify(actual) !== JSON.stringify(expected)) {
        throw new Error(`${name}: expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
      }
      console.log(`PASS ${name}`);
    };

    const order = await createOrder(1);
    await reserveOrderItems(tx, order.id);
    let snapshot = await getInventorySnapshot(tx, product.id);
    assert('normal purchase reserve', { total: snapshot.total, reserved: snapshot.reserved, sold: snapshot.sold, available: snapshot.available }, { total: 10, reserved: 1, sold: 0, available: 9 });

    await tx.order.update({ where: { id: order.id }, data: { shippingStatus: 'DELIVERED' } });
    await recordStatusSale(tx, order.id);
    snapshot = await getInventorySnapshot(tx, product.id);
    assert('successful delivery', { total: snapshot.total, reserved: snapshot.reserved, sold: snapshot.sold, available: snapshot.available }, { total: 10, reserved: 0, sold: 1, available: 9 });

    await tx.order.update({ where: { id: order.id }, data: { status: 'CANCELLED', payment_status: 'CANCELLED' } });
    await recordStatusRelease(tx, order.id, 'CANCELLATION', 'test cancellation');
    snapshot = await getInventorySnapshot(tx, product.id);
    assert('cancellation', { total: snapshot.total, reserved: snapshot.reserved, sold: snapshot.sold, available: snapshot.available }, { total: 10, reserved: 0, sold: 0, available: 10 });

    const refundOrder = await createOrder(1);
    await reserveOrderItems(tx, refundOrder.id);
    await tx.order.update({ where: { id: refundOrder.id }, data: { shippingStatus: 'DELIVERED', paymentStatus: 'PAID' } });
    await recordStatusSale(tx, refundOrder.id);
    await tx.order.update({ where: { id: refundOrder.id }, data: { shippingStatus: 'REFUNDED', paymentStatus: 'REFUNDED' } });
    await recordRefundInventory(tx, refundOrder.id, new Map([[product.id, 1]]));
    snapshot = await getInventorySnapshot(tx, product.id);
    assert('refund with return', { total: snapshot.total, sold: snapshot.sold, available: snapshot.available }, { total: 10, sold: 0, available: 10 });

    const noReturnOrder = await createOrder(1);
    await reserveOrderItems(tx, noReturnOrder.id);
    await tx.order.update({ where: { id: noReturnOrder.id }, data: { shippingStatus: 'DELIVERED', paymentStatus: 'PAID' } });
    await recordStatusSale(tx, noReturnOrder.id);
    await tx.order.update({ where: { id: noReturnOrder.id }, data: { shippingStatus: 'REFUNDED', paymentStatus: 'REFUNDED' } });
    await recordRefundInventory(tx, noReturnOrder.id, new Map());
    snapshot = await getInventorySnapshot(tx, product.id);
    assert('refund without return', { total: snapshot.total, sold: snapshot.sold, available: snapshot.available }, { total: 10, sold: 0, available: 9 });

    const duplicate = await createOrder(1);
    await reserveOrderItems(tx, duplicate.id);
    await tx.order.update({ where: { id: duplicate.id }, data: { shippingStatus: 'DELIVERED' } });
    await recordStatusSale(tx, duplicate.id);
    await recordStatusSale(tx, duplicate.id);
    snapshot = await getInventorySnapshot(tx, product.id);
    assert('duplicate status updates', { total: snapshot.total, sold: snapshot.sold, available: snapshot.available }, { total: 10, sold: 1, available: 8 });

    const multiProduct = await tx.product.create({
      data: { name: `Multiple Inventory ${suffix}`, slug: `multiple-inventory-${suffix}`, sku: `MULTI-${suffix}`, price: 100, stockQuantity: 10 },
    });
    await tx.inventoryMovement.create({ data: { productId: multiProduct.id, movementType: 'PURCHASE', quantity: 10, previousStock: 0, newStock: 10, idempotencyKey: `test-multi-purchase:${multiProduct.id}` } });
    const createMultipleOrder = async (quantity: number) => tx.order.create({
      data: {
        orderNumber: `MULTI-${suffix}-${Math.random().toString(36).slice(2, 8)}`,
        customerName: 'Multiple Test', customerEmail: `multiple-${suffix}@example.com`, customerPhone: '9999999999',
        shippingAddress: { test: true }, subtotal: quantity * 100, totalAmount: quantity * 100,
        paymentMethod: 'COD', paymentStatus: 'PAID', shippingStatus: 'PROCESSING',
        orderItems: { create: [{ productId: multiProduct.id, productName: multiProduct.name, productSku: multiProduct.sku, quantity, unitPrice: 100, totalPrice: quantity * 100 }] },
      }, include: { orderItems: true },
    });

    for (const quantity of [2, 3, 1]) {
      const multiple = await createMultipleOrder(quantity);
      await reserveOrderItems(tx, multiple.id);
      await tx.order.update({ where: { id: multiple.id }, data: { status: 'DELIVERED', payment_status: 'PAID' } });
      await recordStatusSale(tx, multiple.id);
    }
    snapshot = await getInventorySnapshot(tx, multiProduct.id);
    assert('multiple purchases', { total: snapshot.total, sold: snapshot.sold, available: snapshot.available }, { total: 10, sold: 6, available: 4 });

    throw new Error('ROLLBACK_TEST_DATA');
  }, { timeout: 30000, maxWait: 30000 }).catch((error: any) => {
    if (error?.message !== 'ROLLBACK_TEST_DATA') throw error;
  });
}

run().catch((error) => {
  console.error(error);
  process.exit(1);
});
