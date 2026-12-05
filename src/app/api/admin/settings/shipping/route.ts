import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET() {
  try {
    const row = await prisma.storeSetting.findUnique({ where: { setting_key: 'shipping_config' } });
    const config = (row as any)?.setting_value || {
      freeShippingThreshold: 999,
      flatRate: 79,
      codEnabled: true,
      codFee: 49,
      gstPercentage: 18,
    };
    return NextResponse.json({ config });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const config = {
      freeShippingThreshold: parseFloat(body.freeShippingThreshold) || 999,
      flatRate: parseFloat(body.flatRate) || 79,
      codEnabled: body.codEnabled !== undefined ? Boolean(body.codEnabled) : true,
      codFee: parseFloat(body.codFee) || 49,
      gstPercentage: parseFloat(body.gstPercentage) || 18,
      serviceablePinCodes: body.serviceablePinCodes || null,
    };
    await prisma.storeSetting.upsert({
      where: { setting_key: 'shipping_config' },
      update: { setting_value: config },
      create: { setting_key: 'shipping_config', setting_value: config },
    });
    return NextResponse.json({ success: true, config });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
