import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCustomerUser, GUEST_CART_COOKIE } from '@/lib/customer-auth';
import { computeUnitPrice } from '@/lib/cart-pricing';
import { cookies } from 'next/headers';
import crypto from 'crypto';

interface IncomingCartItem {
  productId?: string;
  id?: string;
  slug?: string;
  quantity?: number;
  wristSize?: string | null;
  tier?: string | null;
  ritual?: boolean;
  energized?: boolean;
}

async function getGuestTokenHash(): Promise<{ token: string | null; hash: string | null }> {
  const cookieStore = await cookies();
  const token = cookieStore.get(GUEST_CART_COOKIE)?.value || null;
  if (!token) return { token: null, hash: null };
  return {
    token,
    hash: crypto.createHash('sha256').update(token).digest('hex'),
  };
}

const PRODUCT_SELECT = {
  id: true,
  name: true,
  slug: true,
  price: true,
  primaryImage: true,
  stockQuantity: true,
} as const;

async function fetchHydratedCart(userId: string) {
  const cart = await prisma.cart.findUnique({
    where: { userId },
    include: {
      items: {
        include: { product: { select: PRODUCT_SELECT } },
      },
    },
  });

  if (!cart) return [];

  return cart.items.map((item: any) => {
    const unitPrice = computeUnitPrice(item.product, 'root', false);

    return {
      productId: item.productId,
      id: item.productId,
      name: item.product.name,
      slug: item.product.slug,
      image: item.product.primaryImage,
      tier: 'root',
      ritual: false,
      wristSize: null,
      unitPrice,
      price: unitPrice,
      quantity: item.quantity,
      inStock: (item.product.stockQuantity ?? 0) > 0,
      maxStock: item.product.stockQuantity,
    };
  });
}

async function fetchHydratedGuestCart(cartId: string) {
  const cart = await prisma.cart.findUnique({
    where: { id: cartId },
    include: {
      items: {
        include: { product: { select: PRODUCT_SELECT } },
      },
    },
  });

  if (!cart) return [];

  return cart.items.map((item: any) => {
    const unitPrice = computeUnitPrice(item.product, 'root', false);
    return {
      productId: item.productId,
      id: item.productId,
      name: item.product.name,
      slug: item.product.slug,
      image: item.product.primaryImage,
      tier: 'root',
      ritual: false,
      wristSize: null,
      unitPrice,
      price: unitPrice,
      quantity: item.quantity,
      inStock: (item.product.stockQuantity ?? 0) > 0,
      maxStock: item.product.stockQuantity,
    };
  });
}

async function resolveValidProductIds(items: IncomingCartItem[]): Promise<Map<string, string>> {
  const keys = items
    .map((it) => it.productId || it.id || it.slug)
    .filter((v): v is string => Boolean(v));

  if (keys.length === 0) return new Map();

  const products = await prisma.product.findMany({
    where: { OR: [{ id: { in: keys } }, { slug: { in: keys } }] },
    select: { id: true, slug: true },
  });

  const map = new Map<string, string>();
  for (const p of products) {
    map.set(p.id, p.id);
    map.set(p.slug, p.id);
  }
  return map;
}

function normalizeIncomingItems(items: IncomingCartItem[], productMap: Map<string, string>) {
  const merged = new Map<string, { productId: string; quantity: number }>();

  for (const raw of items) {
    const key = raw.productId || raw.id || raw.slug || '';
    const productId = productMap.get(key);
    if (!productId) continue;

    const qty = Math.max(1, Math.floor(Number(raw.quantity) || 1));
    const existing = merged.get(productId);
    if (existing) {
      existing.quantity += qty;
    } else {
      merged.set(productId, { productId, quantity: qty });
    }
  }

  return Array.from(merged.values());
}

export async function GET() {
  try {
    const user = await getCustomerUser();
    if (!user) {
      const { hash } = await getGuestTokenHash();
      if (!hash) return NextResponse.json({ authenticated: false, guest: true, items: [] });

      const cart = await prisma.cart.findUnique({ where: { guestTokenHash: hash }, include: { items: true } });
      if (!cart) return NextResponse.json({ authenticated: false, guest: true, items: [] });

      const items = await fetchHydratedGuestCart(cart.id);
      return NextResponse.json({ authenticated: false, guest: true, items });
    }

    const items = await fetchHydratedCart(user.userId);
    return NextResponse.json({ authenticated: true, items });
  } catch (error) {
    console.error('GET /api/cart error:', error);
    return NextResponse.json({ error: 'Failed to load cart' }, { status: 500 });
  }
}

export async function PUT(req: Request) {
  try {
    const user = await getCustomerUser();
    const body = await req.json();
    const rawItems: IncomingCartItem[] = Array.isArray(body?.items) ? body.items : [];
    const productMap = await resolveValidProductIds(rawItems);
    const normalized = normalizeIncomingItems(rawItems, productMap);

    let cartId: string;
    let guestToken: string | null = null;
    let guestHash: string | null = null;

    if (user?.userId) {
      const cart = await prisma.cart.upsert({
        where: { userId: user.userId },
        update: {},
        create: { userId: user.userId },
      });
      cartId = cart.id;
    } else {
      const guest = await getGuestTokenHash();
      guestToken = guest.token;
      guestHash = guest.hash;

      if (!guestToken) {
        guestToken = crypto.randomBytes(32).toString('hex');
        guestHash = crypto.createHash('sha256').update(guestToken).digest('hex');
      }

      const cart = await prisma.cart.upsert({
        where: { guestTokenHash: guestHash },
        update: {},
        create: { guestTokenHash: guestHash },
      });
      cartId = cart.id;
    }

    await prisma.$transaction(async (tx: any) => {
      await tx.cartItem.deleteMany({ where: { cartId } });
      if (!user?.userId && normalized.length === 0) {
        await tx.cart.delete({ where: { id: cartId } });
      }
      for (const item of normalized) {
        await tx.cartItem.create({
          data: { cartId, productId: item.productId, quantity: item.quantity },
        });
      }
    });

    const response = user?.userId
      ? NextResponse.json({ authenticated: true, items: await fetchHydratedCart(user.userId) })
      : NextResponse.json({ authenticated: false, guest: true, items: await fetchHydratedGuestCart(cartId) });

    if (!user?.userId && guestToken) {
      response.cookies.set(GUEST_CART_COOKIE, guestToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        path: '/',
        maxAge: 60 * 60 * 24 * 30,
      });
    }

    return response;
  } catch (error) {
    console.error('PUT /api/cart error:', error);
    return NextResponse.json({ error: 'Failed to sync cart' }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const user = await getCustomerUser();
    if (!user?.userId) {
      return NextResponse.json({ authenticated: false, items: [] }, { status: 401 });
    }

    const body = await req.json();
    const guestItems: IncomingCartItem[] = Array.isArray(body?.items) ? body.items : [];

    await prisma.$transaction(async (tx: any) => {
      const userCart = await tx.cart.upsert({
        where: { userId: user.userId },
        update: {},
        create: { userId: user.userId },
        include: { items: true },
      });

      const { hash } = await getGuestTokenHash();
      let guestCartFound = false;
      if (hash) {
        const guestCart = await tx.cart.findUnique({
          where: { guestTokenHash: hash },
          include: { items: true },
        });

        if (guestCart) {
          guestCartFound = true;
          for (const guestItem of guestCart.items) {
            const existing = userCart.items.find((item: any) => item.productId === guestItem.productId);
            if (existing) {
              await tx.cartItem.update({
                where: { id: existing.id },
                data: { quantity: existing.quantity + guestItem.quantity },
              });
            } else {
              await tx.cartItem.create({
                data: { cartId: userCart.id, productId: guestItem.productId, quantity: guestItem.quantity },
              });
            }
          }
          await tx.cart.delete({ where: { id: guestCart.id } });
        }
      }

      // Also merge local guest items passed during login as a fallback.
      if (guestItems.length > 0 && !guestCartFound) {
        const productMap = await resolveValidProductIds(guestItems);
        const normalizedGuest = normalizeIncomingItems(guestItems, productMap);
        for (const guestItem of normalizedGuest) {
          const existing = await tx.cartItem.findFirst({
            where: { cartId: userCart.id, productId: guestItem.productId },
          });
          if (existing) {
            await tx.cartItem.update({
              where: { id: existing.id },
              data: { quantity: existing.quantity + guestItem.quantity },
            });
          } else {
            await tx.cartItem.create({
              data: { cartId: userCart.id, productId: guestItem.productId, quantity: guestItem.quantity },
            });
          }
        }
      }
    });

    const items = await fetchHydratedCart(user.userId);
    const response = NextResponse.json({ authenticated: true, items });
    response.cookies.delete(GUEST_CART_COOKIE);
    return response;
  } catch (error) {
    console.error('POST /api/cart error:', error);
    return NextResponse.json({ error: 'Failed to merge carts' }, { status: 500 });
  }
}

export async function DELETE() {
  try {
    const user = await getCustomerUser();
    if (!user) {
      const { hash } = await getGuestTokenHash();
      if (!hash) return NextResponse.json({ authenticated: false, guest: true, items: [] });

      const cart = await prisma.cart.findUnique({ where: { guestTokenHash: hash } });
      if (cart) {
        await prisma.cartItem.deleteMany({ where: { cartId: cart.id } });
        await prisma.cart.delete({ where: { id: cart.id } });
      }

      const response = NextResponse.json({ authenticated: false, guest: true, items: [] });
      response.cookies.delete(GUEST_CART_COOKIE);
      return response;
    }

    const cart = await prisma.cart.findUnique({ where: { userId: user.userId } });
    if (cart) {
      await prisma.cartItem.deleteMany({ where: { cartId: cart.id } });
      await prisma.cart.delete({ where: { id: cart.id } });
    }

    return NextResponse.json({ authenticated: true, items: [] });
  } catch (error) {
    console.error('DELETE /api/cart error:', error);
    return NextResponse.json({ error: 'Failed to clear cart' }, { status: 500 });
  }
}
