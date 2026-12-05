import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

const DEFAULT_CONFIG = {
  freeShippingThreshold: 999,
  flatRate: 79,
  codEnabled: true,
  codFee: 49,
  gstPercentage: 18,
  serviceablePinCodes: null,
};

export async function GET() {
  try {
    const row = await prisma.store_settings.findUnique({
      where: { setting_key: 'shipping_config' },
    });

    const config = (row as any)?.setting_value
      ? { ...DEFAULT_CONFIG, ...(row as any).setting_value }
      : DEFAULT_CONFIG;

    return NextResponse.json({ config });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const numberOrDefault = (value: unknown, fallback: number) => {
      const numeric = typeof value === 'number' ? value : Number(value);
      return Number.isFinite(numeric) ? numeric : fallback;
    };

    const config = {
      freeShippingThreshold: numberOrDefault(body.freeShippingThreshold, DEFAULT_CONFIG.freeShippingThreshold),
      flatRate: numberOrDefault(body.flatRate, DEFAULT_CONFIG.flatRate),
      codEnabled: body.codEnabled !== undefined ? Boolean(body.codEnabled) : true,
      codFee: numberOrDefault(body.codFee, DEFAULT_CONFIG.codFee),
      gstPercentage: numberOrDefault(body.gstPercentage, DEFAULT_CONFIG.gstPercentage),
      serviceablePinCodes: body.serviceablePinCodes || null,
    };

    await prisma.store_settings.upsert({
      where: { setting_key: 'shipping_config' },
      update: { setting_value: config },
      create: { setting_key: 'shipping_config', setting_value: config },
    });

    return NextResponse.json({ success: true, config });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
