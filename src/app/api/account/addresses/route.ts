import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import jwt from 'jsonwebtoken';
import { prisma } from '@/lib/prisma';

async function getUserId() {
  const cookieStore = await cookies();
  const token = cookieStore.get('customer_token')?.value;
  if (!token) return null;

  try {
    const secret = process.env.JWT_SECRET || 'ditvi-crochet_admin_jwt_secret_token_2026';
    const decoded = jwt.verify(token, secret) as { userId?: string };
    return decoded.userId || null;
  } catch {
    return null;
  }
}

export async function POST(req: Request) {
  const userId = await getUserId();
  if (!userId) return NextResponse.json({ error: 'Authentication required' }, { status: 401 });

  try {
    const body = await req.json();
    const fullName = String(body.fullName || '').trim();
    const phone = String(body.phone || '').replace(/[^0-9]/g, '').trim();
    const addressLine1 = String(body.flatBuilding || '').trim();
    const addressLine2 = String(body.streetArea || '').trim();
    const landmark = String(body.landmark || '').trim();
    const city = String(body.city || '').trim();
    const state = String(body.state || '').trim();
    const pincode = String(body.pinCode || '').replace(/[^0-9]/g, '').trim();

    if (!fullName || phone.length !== 10 || !addressLine1 || !addressLine2 || !city || !state || pincode.length !== 6) {
      return NextResponse.json({ error: 'Please complete all required address fields.' }, { status: 400 });
    }

    const address = await prisma.$transaction(async (tx: any) => {
      const id = body.id ? String(body.id) : null;
      let isDefault = body.isDefault === true;

      if (id) {
        const existing = await tx.address.findFirst({ where: { id, user_id: userId } });
        if (!existing) return null;
        if (typeof body.isDefault !== 'boolean') isDefault = existing.isDefault === true;
      }

      const count = await tx.address.count({ where: { user_id: userId } });
      if (count === 0 || isDefault) {
        await tx.address.updateMany({ where: { user_id: userId }, data: { is_default: false } });
      }
      if (count === 0) isDefault = true;

      const data = {
        full_name: fullName,
        phone,
        address_line1: addressLine1,
        address_line2: addressLine2,
        landmark: landmark || null,
        city,
        state,
        pincode,
        is_default: isDefault,
      };

      if (id) {
        await tx.address.updateMany({ where: { id, user_id: userId }, data });
        return tx.address.findFirst({ where: { id, user_id: userId } });
      }
      return tx.address.create({ data: { user_id: userId, ...data } });
    });

    if (!address) return NextResponse.json({ error: 'Address not found' }, { status: 404 });
    return NextResponse.json({ success: true, address });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Could not save address' }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  const userId = await getUserId();
  if (!userId) return NextResponse.json({ error: 'Authentication required' }, { status: 401 });

  try {
    const { id, isDefault } = await req.json();
    if (!id) return NextResponse.json({ error: 'Address ID is required' }, { status: 400 });

    if (isDefault !== true) {
      return NextResponse.json({ error: 'isDefault must be true' }, { status: 400 });
    }

    const updated = await prisma.$transaction(async (tx: any) => {
      const existing = await tx.address.findFirst({ where: { id: String(id), user_id: userId } });
      if (!existing) return false;
      await tx.address.updateMany({ where: { user_id: userId }, data: { is_default: false } });
      await tx.address.updateMany({ where: { id: String(id), user_id: userId }, data: { is_default: true } });
      return true;
    });

    if (!updated) return NextResponse.json({ error: 'Address not found' }, { status: 404 });
    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Could not update address' }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  const userId = await getUserId();
  if (!userId) return NextResponse.json({ error: 'Authentication required' }, { status: 401 });

  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');
    if (!id) return NextResponse.json({ error: 'Address ID is required' }, { status: 400 });

    const deleted = await prisma.$transaction(async (tx: any) => {
      const address = await tx.address.findFirst({ where: { id, user_id: userId } });
      if (!address) return false;
      await tx.address.deleteMany({ where: { id, user_id: userId } });

      if (address.isDefault === true) {
        const replacement = await tx.address.findFirst({
          where: { user_id: userId },
          orderBy: [{ created_at: 'desc' }],
        });
        if (replacement) {
          await tx.address.updateMany({ where: { id: replacement.id, user_id: userId }, data: { is_default: true } });
        }
      }
      return true;
    });

    if (!deleted) return NextResponse.json({ error: 'Address not found' }, { status: 404 });
    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Could not delete address' }, { status: 500 });
  }
}
