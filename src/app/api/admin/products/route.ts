import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

const textValue = (value: unknown) => typeof value === 'string' ? value.trim() : '';
const limitedText = (value: unknown, maxLength: number) => textValue(value).slice(0, maxLength);

export async function GET() {
  try {
    const products = await prisma.product.findMany({
      include: {
        category: true,
        media: { orderBy: { position: 'asc' } },
        inventoryMovements: { orderBy: { createdAt: 'desc' } },
        orderItems: {
          select: {
            quantity: true,
            orders: {
              select: {
                payment_status: true,
                status: true,
              },
            },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    const enriched = products.map((p: any) => {
      let soldCount = 0;
      let reservedStock = 0;
      let cancelledCount = 0;
      let refundedCount = 0;

      for (const item of p.orderItems) {
        const order = item.orders;
        const paymentStatus = String(order?.payment_status || '').toUpperCase();
        const shippingStatus = String(order?.status || '').toUpperCase();
        const quantity = Number(item.quantity || 0);

        if (shippingStatus === 'CANCELLED' || paymentStatus === 'CANCELLED') {
          cancelledCount += quantity;
        } else if (shippingStatus === 'REFUNDED' || paymentStatus === 'REFUNDED' || paymentStatus === 'PARTIALLY_REFUNDED') {
          refundedCount += quantity;
        } else if (shippingStatus === 'DELIVERED') {
          soldCount += quantity;
        } else if (!['FAILED', 'CANCELLED', 'REFUNDED'].includes(paymentStatus)) {
          reservedStock += quantity;
        }
      }

      const noReturnRefunded = p.inventoryMovements
        ?.filter((movement: any) => movement.movementType === 'REFUND_NO_RETURN')
        .reduce((sum: number, movement: any) => sum + Number(movement.quantity || 0), 0) || 0;
      const totalStock = Number(p.stockQuantity ?? 0);
      const availableStock = Math.max(0, totalStock - reservedStock - soldCount - noReturnRefunded);

      const { orderItems, inventoryMovements, inventory_movements, ...rest } = p;
      return {
        ...rest,
        primaryImage: rest.primaryImageUrl || rest.media?.[0]?.url || null,
        totalStock,
        soldCount,
        reservedStock,
        refundedCount,
        cancelledCount,
        availableStock,
      };
    });

    return NextResponse.json({ products: enriched });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const {
      name,
      slug,
      shortDescription,
      description,
      price,
      compareAtPrice,
      rootPrice,
      auraPrice,
      divinePrice,
      energyRitualPrice,
      energyRitualDesc,
      structuredContent,
      sku,
      barcode,
      mpn,
      categoryId,
      beadSize,
      primaryCrystal,
      associatedChakra,
      rulingPlanet,
      zodiacSigns,
      mulankNumber,
      stockQuantity,
      pieceCount,
      primaryImage,
      seoTitle,
      seoDescription,
      seoKeywords,
      canonicalUrl,
      ogTitle,
      ogDescription,
      ogImage,
      twitterTitle,
      twitterDescription,
      twitterImage,
      indexable,
      colors,
      yarnType,
      makingTime,
      material,
      giftWrapPrice,
      giftWrapDesc,
      isFeatured,
      isBestSeller,
      isNewArrival,
      isPersonalized,
      media,
    } = body;

    let targetCategoryId = categoryId;
    if (!targetCategoryId) {
      const firstCat = await prisma.category.findFirst();
      if (!firstCat) {
        return NextResponse.json(
          { error: 'Please create a category first before adding a product.' },
          { status: 400 }
        );
      }
      targetCategoryId = firstCat.id;
    }

    const cleanName = limitedText(name, 255);
    const cleanSku = limitedText(sku || `DC-${Math.floor(100000 + Math.random() * 900000)}`, 100);
    const cleanSlug = limitedText(
      slug || `${cleanName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')}-${Math.floor(100 + Math.random() * 900)}`,
      280
    );

    if (!cleanName) return NextResponse.json({ error: 'Product name is required.' }, { status: 400 });
    if (!cleanSku) return NextResponse.json({ error: 'Product SKU is required.' }, { status: 400 });

    const extraRootPrice = rootPrice ? Number(rootPrice) : null;
    const extraAuraPrice = auraPrice ? Number(auraPrice) : null;
    const extraDivinePrice = divinePrice ? Number(divinePrice) : null;
    const extraRitualPrice = energyRitualPrice !== undefined ? Number(energyRitualPrice) : 150.0;
    const extraRitualDesc =
      energyRitualDesc ||
      'Your bracelet will be purified and energized through sacred rituals to enhance protection, confidence, and success energy.';
    const extraStructured = structuredContent || null;

    const baseData = {
      name: cleanName,
      slug: cleanSlug,
      shortDescription: limitedText(shortDescription, 500) || '',
      description: limitedText(description, 2000) || '',
      price: Number(price || rootPrice || 0),
      compareAtPrice: compareAtPrice ? Number(compareAtPrice) : null,
      sku: cleanSku,
      barcode: limitedText(barcode, 100) || null,
      mpn: limitedText(mpn, 100) || null,
      categories: { connect: { id: targetCategoryId } },
      stockQuantity: parseInt(stockQuantity, 10) || 0,
      pieceCount: Math.max(1, parseInt(pieceCount, 10) || 1),
      primaryImageUrl: primaryImage || 'https://images.unsplash.com/photo-1611591475847-f8eec4a022b7?auto=format&fit=crop&w=1200&q=80',
      colors: Array.isArray(colors) ? colors.filter((color) => /^#[0-9A-Fa-f]{6}$/.test(color)) : [],
      yarnType: limitedText(yarnType, 100) || null,
      makingTime: limitedText(makingTime, 50) || null,
      material: limitedText(material, 100) || null,
      giftWrapPrice: giftWrapPrice !== undefined ? Number(giftWrapPrice) : 0,
      giftWrapDescription: giftWrapDesc || 'Beautifully packed in an eco-friendly gift box with a handwritten note.',
      isFeatured: Boolean(isFeatured),
      isBestSeller: Boolean(isBestSeller),
      isNewArrival: Boolean(isNewArrival),
      isPersonalized: Boolean(isPersonalized),
      seoTitle: limitedText(seoTitle, 60) || null,
      seoDescription: limitedText(seoDescription, 160) || null,
      seoKeywords: [],
      canonicalUrl: limitedText(canonicalUrl, 255) || null,
      ogTitle: limitedText(ogTitle, 60) || null,
      ogDescription: limitedText(ogDescription, 160) || null,
      ogImageUrl: ogImage || null,
      twitterTitle: limitedText(twitterTitle, 60) || null,
      twitterDescription: limitedText(twitterDescription, 160) || null,
      twitterImageUrl: twitterImage || null,
      indexable: indexable !== undefined ? Boolean(indexable) : true,
      structuredContent: extraStructured,
    };

    let product: any;
    try {
      product = await prisma.product.create({
        data: baseData as any,
        include: { categories: true, product_media: { orderBy: { position: 'asc' } } },
      });
    } catch (createErr: any) {
      throw createErr;
    }

    const initialStock = parseInt(stockQuantity, 10) || 0;
    if (initialStock > 0) {
      await prisma.inventoryMovement.create({
        data: {
          productId: product.id,
          movementType: 'PURCHASE',
          quantity: initialStock,
          previousStock: 0,
          newStock: initialStock,
          idempotencyKey: `purchase:create:${product.id}`,
          note: 'Initial inventory purchase',
        },
      });
    }

    if (Array.isArray(media) && media.length > 0) {
      await prisma.productMedia.createMany({
        data: media
          .filter((item: any) => item?.url && (item.type === 'image' || item.type === 'video'))
          .map((item: any, index: number) => ({
            productId: product.id,
            mediaType: item.type === 'video' ? 'VIDEO' : 'IMAGE',
            url: String(item.url),
            googleDriveFileId: item.fileId ? String(item.fileId) : null,
            name: item.name ? String(item.name) : null,
            position: Number.isInteger(item.position) ? item.position : index + 1,
          })),
      });
      product = await prisma.product.findUnique({
        where: { id: product.id },
        include: { category: true, media: { orderBy: { position: 'asc' } } },
      });
    }

    return NextResponse.json({ success: true, product });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
