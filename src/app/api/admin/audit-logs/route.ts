import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import jwt from 'jsonwebtoken';
import { prisma } from '@/lib/prisma';

export async function GET() {
  try {
    const token = (await cookies()).get('admin_token')?.value;
    if (!token) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET || 'ditvi-crochet_admin_jwt_secret_token_2026') as { role?: string };
      if (decoded.role !== 'ADMIN') return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    } catch {
      return NextResponse.json({ error: 'Invalid session' }, { status: 401 });
    }

    const [recentUsers, recentOtps, recentSessions, recentOrders] = await Promise.all([
      prisma.user.findMany({
        take: 15,
        orderBy: { created_at: 'desc' },
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
          created_at: true,
        },
      }),
      prisma.userOtp.findMany({
        take: 20,
        orderBy: { created_at: 'desc' },
        select: {
          id: true,
          email: true,
          purpose: true,
          is_used: true,
          created_at: true,
          used_at: true,
        },
      }),
      prisma.authSession.findMany({
        take: 15,
        orderBy: { created_at: 'desc' },
        include: {
          users: {
            select: { name: true, email: true, role: true },
          },
        },
      }),
      prisma.order.findMany({
        take: 15,
        orderBy: { created_at: 'desc' },
        select: {
          id: true,
          order_number: true,
          customer_name: true,
          customer_email: true,
          total_amount: true,
          payment_status: true,
          status: true,
          created_at: true,
        },
      }),
    ]);

    const events: any[] = [];

    // Map User registrations
    recentUsers.forEach((u: any) => {
      events.push({
        id: `user-reg-${u.id}`,
        title: 'New Patron Registered',
        description: `${u.name} (${u.email}) created a new account on Ditvi Crochet.`,
        type: 'user',
        category: 'Registration',
        timestamp: u.createdAt,
        email: u.email,
        unread: false,
      });
    });

    // Map User Login / Sessions
    recentSessions.forEach((s: any) => {
      const sessionUser = s.users;
      if (!sessionUser) return;
      events.push({
        id: `user-login-${s.id}`,
        title: sessionUser.role === 'ADMIN' ? 'Admin Signed In' : 'User Patron Logged In',
        description: `${sessionUser.name} (${sessionUser.email}) authenticated and created an active web session.`,
        type: 'security',
        category: 'Login',
        timestamp: s.createdAt,
        email: sessionUser.email,
        unread: false,
      });
    });

    // Map Password Reset / OTP Activity
    recentOtps.forEach((o: any) => {
      if (o.purpose !== 'PASSWORD_RESET') return;
      events.push({
        id: `otp-req-${o.id}`,
        title: o.isUsed ? 'Password Reset Successfully' : 'Password Reset Requested',
        description: o.isUsed
          ? `Patron (${o.email}) verified reset OTP and updated their account password.`
          : `Patron (${o.email}) initiated forgot password and requested a verification OTP.`,
        type: 'security',
        category: o.isUsed ? 'Password Reset' : 'Forgot Password',
        timestamp: o.isUsed && o.usedAt ? o.usedAt : o.createdAt,
        email: o.email,
        unread: !o.isUsed,
      });
    });

    // Map Orders
    recentOrders.forEach((o: any) => {
      events.push({
        id: `order-evt-${o.id}`,
        title: `Order #${o.orderNumber} Placed`,
        description: `${o.customerName} (${o.customerEmail}) ordered items for ₹${o.totalAmount} (Status: ${o.paymentStatus} / ${o.shippingStatus}).`,
        type: 'order',
        category: 'Order Activity',
        timestamp: o.createdAt,
        email: o.customerEmail,
        unread: o.paymentStatus === 'PAID',
      });
    });

    // Sort descending by timestamp
    events.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

    return NextResponse.json({
      success: true,
      count: events.length,
      events,
    });
  } catch (error: any) {
    console.error('Audit activity fetch error:', error);
    return NextResponse.json({ error: error.message || 'Could not load audit activity' }, { status: 500 });
  }
}
