import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const filter = (searchParams.get('filter') || 'all').toLowerCase();

    const where: any = {};
    if (filter === 'unread') where.is_read = false;
    if (filter === 'read') where.is_read = true;

    const [submissions, unreadCount, totalCount] = await Promise.all([
      prisma.contact_messages.findMany({
        where,
        orderBy: { created_at: 'desc' },
      }),
      prisma.contact_messages.count({ where: { is_read: false } }),
      prisma.contact_messages.count(),
    ]);

    const serialized = submissions.map((submission: any) => ({
      id: submission.id,
      name: submission.name,
      email: submission.email,
      phone: submission.phone,
      subject: submission.subject,
      message: submission.message,
      status: submission.replied_at ? 'REPLIED' : submission.is_read ? 'READ' : 'UNREAD',
      isRead: submission.is_read,
      repliedAt: submission.replied_at,
      createdAt: submission.created_at,
    }));

    return NextResponse.json({
      submissions: serialized,
      stats: { unread: unreadCount, total: totalCount },
    });
  } catch (error: any) {
    console.error('Error fetching contact submissions:', error);
    return NextResponse.json({ error: 'Failed to fetch contact submissions' }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  try {
    const { id, status } = await req.json();
    if (!id || !status) {
      return NextResponse.json({ error: 'ID and status are required' }, { status: 400 });
    }

    const normalized = String(status).toUpperCase();
    const updated = await prisma.contact_messages.update({
      where: { id },
      data: {
        is_read: normalized !== 'UNREAD',
        replied_at: normalized === 'REPLIED' ? new Date() : undefined,
      },
    });

    return NextResponse.json({ success: true, submission: updated });
  } catch (error: any) {
    console.error('Error updating submission:', error);
    return NextResponse.json({ error: 'Failed to update submission' }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  try {
    const id = new URL(req.url).searchParams.get('id');
    if (!id) return NextResponse.json({ error: 'ID is required' }, { status: 400 });

    await prisma.contact_messages.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error('Error deleting submission:', error);
    return NextResponse.json({ error: 'Failed to delete submission' }, { status: 500 });
  }
}
