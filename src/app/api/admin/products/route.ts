import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET() {
  try {
    const products = await prisma.product.findMany({
      include: {
        category: true,
        images: true,
        media: { orderBy: { position: 'asc' } },
        orderItems: {
          select: {
            quantity: true,
            order: {
              select: {
                paymentStatus: true,
                shippingStatus: true,
              },
            },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    const enriched = products.map((p) => {
      let activeSold = 0;
      let cancelledCount = 0;
      let refundedCount = 0;

      for (const item of p.orderItems) {
        const pStatus = (item.order?.paymentStatus || '').toUpperCase();
        const sStatus = (item.order?.shippingStatus || '').toUpperCase();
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

    const baseData = {
      name,
      slug: cleanSlug,
      shortDescription: shortDescription || '',
      description: description || '',
      price: Number(price || rootPrice || 0),
      compareAtPrice: compareAtPrice ? Number(compareAtPrice) : null,
      sku: sku || `REHAS-${Math.floor(1000 + Math.random() * 9000)}`,
      barcode: barcode || null,
      mpn: mpn || null,
      categoryId: targetCategoryId,
      beadSize: beadSize || '8mm',
      primaryCrystal: primaryCrystal || null,
      associatedChakra: associatedChakra || null,
      rulingPlanet: rulingPlanet || null,
      zodiacSigns: zodiacSigns || null,
      mulankNumber: mulankNumber || null,
      stockQuantity: parseInt(stockQuantity, 10) || 0,
      inStock: (parseInt(stockQuantity, 10) || 0) > 0,
      primaryImage: primaryImage || 'https://images.unsplash.com/photo-1611591475847-f8eec4a022b7?auto=format&fit=crop&w=1200&q=80',
      colors: Array.isArray(colors) ? colors.filter((color) => /^#[0-9A-Fa-f]{6}$/.test(color)) : [],
      yarnType: yarnType || null,
      makingTime: makingTime || null,
      material: material || null,
      giftWrapPrice: giftWrapPrice !== undefined ? Number(giftWrapPrice) : 0,
      giftWrapDesc: giftWrapDesc || 'Beautifully packed in an eco-friendly gift box with a handwritten note.',
      isFeatured: Boolean(isFeatured),
      isBestSeller: Boolean(isBestSeller),
      isNewArrival: Boolean(isNewArrival),
      isPersonalized: Boolean(isPersonalized),
    };

    const extraRootPrice = rootPrice ? Number(rootPrice) : null;
    const extraAuraPrice = auraPrice ? Number(auraPrice) : null;
    const extraDivinePrice = divinePrice ? Number(divinePrice) : null;
    const extraRitualPrice = energyRitualPrice !== undefined ? Number(energyRitualPrice) : 150.0;
    const extraRitualDesc =
      energyRitualDesc ||
      'Your bracelet will be purified and energized through sacred rituals to enhance protection, confidence, and success energy.';
    const extraStructured = structuredContent || null;

    let product: any;
    try {
      product = await prisma.product.create({
        data: {
          ...baseData,
          rootPrice: extraRootPrice,
          auraPrice: extraAuraPrice,
          divinePrice: extraDivinePrice,
          energyRitualPrice: extraRitualPrice,
          energyRitualDesc: extraRitualDesc,
          structuredContent: extraStructured,
        },
        include: { category: true, images: true, media: { orderBy: { position: 'asc' } } },
      });
    } catch (createErr: any) {
      if (String(createErr?.message || '').includes('Unknown argument')) {
        // Fallback when next dev holds a pre-migration PrismaClient singleton in memory
        product = await prisma.product.create({
          data: baseData,
          include: { category: true, images: true },
        });
        await prisma.$executeRawUnsafe(
          `UPDATE "Product" SET "rootPrice" = $1, "auraPrice" = $2, "divinePrice" = $3, "energyRitualPrice" = $4, "energyRitualDesc" = $5, "structuredContent" = $6::jsonb WHERE id = $7`,
          extraRootPrice,
          extraAuraPrice,
          extraDivinePrice,
          extraRitualPrice,
          extraRitualDesc,
          extraStructured ? JSON.stringify(extraStructured) : null,
          product.id
        );
        product = {
          ...product,
          rootPrice: extraRootPrice,
          auraPrice: extraAuraPrice,
          divinePrice: extraDivinePrice,
          energyRitualPrice: extraRitualPrice,
          energyRitualDesc: extraRitualDesc,
          structuredContent: extraStructured,
        };
      } else {
        throw createErr;
      }
    }

    if (Array.isArray(media) && media.length > 0) {
      await prisma.productMedia.createMany({
        data: media
          .filter((item: any) => item?.url && (item.type === 'image' || item.type === 'video'))
          .map((item: any, index: number) => ({
            productId: product.id,
            type: item.type,
            url: String(item.url),
            fileId: item.fileId ? String(item.fileId) : null,
            name: item.name ? String(item.name) : null,
            position: Number.isInteger(item.position) ? item.position : index + 1,
          })),
      });
      product = await prisma.product.findUnique({
        where: { id: product.id },
        include: { category: true, images: true, media: { orderBy: { position: 'asc' } } },
      });
    }

    return NextResponse.json({ success: true, product });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
