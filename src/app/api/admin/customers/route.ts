import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET() {
  try {
    const [orders, users] = await Promise.all([
      prisma.orders.findMany({
        select: {
          id: true,
          order_number: true,
          user_id: true,
          customer_name: true,
          customer_email: true,
          customer_phone: true,
          shipping_address: true,
          total_amount: true,
          payment_status: true,
          status: true,
          created_at: true,
        },
        orderBy: { created_at: 'desc' },
      }),
      prisma.users.findMany({
        where: { role: 'CUSTOMER' },
        select: {
          id: true,
          name: true,
          email: true,
          phone: true,
          created_at: true,
          addresses: {
            select: {
              id: true,
              full_name: true,
              phone: true,
              address_line1: true,
              address_line2: true,
              landmark: true,
              city: true,
              state: true,
              pincode: true,
              is_default: true,
            },
          },
        },
        orderBy: { created_at: 'desc' },
      }),
    ]);

    const customerMap = new Map<string, any>();

    for (const user of users) {
      const emailKey = user.email.toLowerCase().trim();
      const defaultAddress = user.addresses.find((address: any) => address.is_default) || user.addresses[0];
      customerMap.set(emailKey, {
        id: user.id,
        userId: user.id,
        name: user.name,
        email: user.email,
        phone: user.phone || defaultAddress?.phone || 'N/A',
        type: 'Registered Patron',
        joinedAt: user.created_at,
        city: defaultAddress?.city || 'Location Pending',
        state: defaultAddress?.state || '',
        defaultAddress: defaultAddress
          ? `${defaultAddress.address_line1 || ''}${defaultAddress.address_line2 ? ', ' + defaultAddress.address_line2 : ''}, ${defaultAddress.city}, ${defaultAddress.state} - ${defaultAddress.pincode}`
          : 'Location Pending',
        totalOrders: 0,
        totalSpent: 0,
        paidAmount: 0,
        pendingAmount: 0,
        cancelledAmount: 0,
        paidCount: 0,
        pendingCount: 0,
        cancelledCount: 0,
        orders: [],
      });
    }

    for (const order of orders) {
      const emailKey = String(order.customer_email || '').toLowerCase().trim();
      if (!emailKey) continue;

      if (!customerMap.has(emailKey)) {
        const address = order.shipping_address as any;
        customerMap.set(emailKey, {
          id: `guest-${order.id}`,
          userId: null,
          name: order.customer_name || 'Valued Guest',
          email: order.customer_email,
          phone: order.customer_phone || 'N/A',
          type: 'Guest Shopper',
          joinedAt: order.created_at,
          city: address?.city || 'Location Pending',
          state: address?.state || '',
          defaultAddress: address?.city
            ? `${address.city}, ${address.state || ''} - ${address.pinCode || address.pincode || ''}`
            : 'Location Pending',
          totalOrders: 0,
          totalSpent: 0,
          paidAmount: 0,
          pendingAmount: 0,
          cancelledAmount: 0,
          paidCount: 0,
          pendingCount: 0,
          cancelledCount: 0,
          orders: [],
        });
      }

      const customer = customerMap.get(emailKey);
      const amount = Number(order.total_amount ?? 0);
      const paymentStatus = String(order.payment_status || 'PENDING').toUpperCase();
      const orderStatus = String(order.status || '').toUpperCase();

      customer.totalOrders += 1;
      customer.totalSpent += amount;

      const cancelled = paymentStatus === 'CANCELLED' || paymentStatus === 'REFUNDED' || orderStatus === 'CANCELLED' || orderStatus === 'RETURNED';
      const paid = paymentStatus === 'PAID';

      if (cancelled) {
        customer.cancelledAmount += amount;
        customer.cancelledCount += 1;
      } else if (paid) {
        customer.paidAmount += amount;
        customer.paidCount += 1;
      } else {
        customer.pendingAmount += amount;
        customer.pendingCount += 1;
      }

      customer.orders.push({
        id: order.id,
        orderNumber: order.order_number,
        totalAmount: amount,
        paymentStatus: order.payment_status,
        shippingStatus: order.status,
        createdAt: order.created_at,
      });
    }

    const customers = Array.from(customerMap.values());
    const overview = {
      totalCustomers: customers.length,
      registeredCount: customers.filter((customer) => customer.type === 'Registered Patron').length,
      guestCount: customers.filter((customer) => customer.type === 'Guest Shopper').length,
      totalOrders: customers.reduce((sum, customer) => sum + customer.totalOrders, 0),
      totalLifetimeSpend: customers.reduce((sum, customer) => sum + customer.totalSpent, 0),
      totalPaidAmount: customers.reduce((sum, customer) => sum + customer.paidAmount, 0),
      totalPendingAmount: customers.reduce((sum, customer) => sum + customer.pendingAmount, 0),
      totalCancelledAmount: customers.reduce((sum, customer) => sum + customer.cancelledAmount, 0),
    };

    return NextResponse.json({ customers, overview });
  } catch (error: any) {
    console.error('Error in /api/admin/customers:', error);
    return NextResponse.json({ error: error.message || 'Could not fetch customers' }, { status: 500 });
  }
}
