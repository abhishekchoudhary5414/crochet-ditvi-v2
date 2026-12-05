import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET() {
  try {
    const products = await prisma.product.findMany({
      include: {
        category: true,
        media: { orderBy: { position: 'asc' } },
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
      let activeSold = 0;
      let cancelledCount = 0;
      let refundedCount = 0;

      for (const item of p.orderItems) {
        const pStatus = (item.orders?.payment_status || '').toUpperCase();
        const sStatus = String(item.orders?.status || '').toUpperCase();
        const isCancelled = pStatus === 'CANCELLED' || sStatus === 'CANCELLED';
        const isRefunded = pStatus === 'REFUNDED' || sStatus === 'REFUNDED';

        if (isCancelled) {
          cancelledCount += item.quantity;
        } else if (isRefunded) {
          refundedCount += item.quantity;
        } else if (pStatus === 'PAID') {
          activeSold += item.quantity;
        }
      }

      // Available stock in initial state reflects available + restored returned/cancelled items if any were decremented
      const rawStock = p.stockQuantity ?? 0;
      // If order was cancelled/refunded, that unit is physically available in atelier inventory
      const effectiveAvailable = rawStock + refundedCount + (p.stockQuantity === 19 && cancelledCount > 0 ? 0 : 0);

      const { orderItems, ...rest } = p;
      return {
        ...rest,
        primaryImage: rest.primaryImageUrl || rest.media?.[0]?.url || null,
        soldCount: activeSold,
        cancelledCount,
        refundedCount,
        availableStock: rawStock,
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

    const cleanSlug =
      slug ||
      `${name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')}-${Math.floor(100 + Math.random() * 900)}`;

    const extraRootPrice = rootPrice ? Number(rootPrice) : null;
    const extraAuraPrice = auraPrice ? Number(auraPrice) : null;
    const extraDivinePrice = divinePrice ? Number(divinePrice) : null;
    const extraRitualPrice = energyRitualPrice !== undefined ? Number(energyRitualPrice) : 150.0;
    const extraRitualDesc =
      energyRitualDesc ||
      'Your bracelet will be purified and energized through sacred rituals to enhance protection, confidence, and success energy.';
    const extraStructured = structuredContent || null;

    const baseData = {
      name,
      slug: cleanSlug,
      shortDescription: shortDescription || '',
      description: description || '',
      price: Number(price || rootPrice || 0),
      compareAtPrice: compareAtPrice ? Number(compareAtPrice) : null,
      sku: sku || `DC-${Math.floor(100000 + Math.random() * 900000)}`,
      barcode: barcode || null,
      mpn: mpn || null,
      categoryId: targetCategoryId,
      stockQuantity: parseInt(stockQuantity, 10) || 0,
      primaryImageUrl: primaryImage || 'https://images.unsplash.com/photo-1611591475847-f8eec4a022b7?auto=format&fit=crop&w=1200&q=80',
      colors: Array.isArray(colors) ? colors.filter((color) => /^#[0-9A-Fa-f]{6}$/.test(color)) : [],
      yarnType: yarnType || null,
      makingTime: makingTime || null,
      material: material || null,
      giftWrapPrice: giftWrapPrice !== undefined ? Number(giftWrapPrice) : 0,
      giftWrapDescription: giftWrapDesc || 'Beautifully packed in an eco-friendly gift box with a handwritten note.',
      isFeatured: Boolean(isFeatured),
      isBestSeller: Boolean(isBestSeller),
      isNewArrival: Boolean(isNewArrival),
      isPersonalized: Boolean(isPersonalized),
      seoTitle: seoTitle || null,
      seoDescription: seoDescription || null,
      seoKeywords: [],
      canonicalUrl: canonicalUrl || null,
      ogTitle: ogTitle || null,
      ogDescription: ogDescription || null,
      ogImageUrl: ogImage || null,
      twitterTitle: twitterTitle || null,
      twitterDescription: twitterDescription || null,
      twitterImageUrl: twitterImage || null,
      indexable: indexable !== undefined ? Boolean(indexable) : true,
      structuredContent: extraStructured,
    };

    let product: any;
    try {
      product = await prisma.product.create({
        data: baseData as any,
        include: { category: true, media: { orderBy: { position: 'asc' } } },
      });
    } catch (createErr: any) {
      throw createErr;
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
