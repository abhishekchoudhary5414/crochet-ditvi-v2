import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { deleteFileFromDrive } from '@/lib/google-drive';

const textValue = (value: unknown) => typeof value === 'string' ? value.trim() : '';
const limitedText = (value: unknown, maxLength: number) => textValue(value).slice(0, maxLength);

export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const product = await prisma.product.findUnique({
      where: { id },
      include: { categories: true, product_media: { orderBy: { position: 'asc' } } },
    });

    if (!product) {
      return NextResponse.json({ error: 'Product not found' }, { status: 404 });
    }

    return NextResponse.json({ product });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function PUT(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await req.json();

    const existing = await prisma.product.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: 'Product not found' }, { status: 404 });
    }

    const parsedStock = body.stockQuantity !== undefined
      ? parseInt(body.stockQuantity, 10)
      : existing.stockQuantity;

    const parsedPieceCount = body.pieceCount !== undefined
      ? Math.max(1, parseInt(body.pieceCount, 10) || 1)
      : existing.pieceCount;

    const baseUpdate = {
      name: limitedText(body.name ?? existing.name, 255),
      sku: limitedText(body.sku ?? existing.sku, 100),
      shortDescription: limitedText(body.shortDescription ?? existing.shortDescription, 500),
      description: body.description ?? existing.description,
      price: body.price !== undefined ? Number(body.price) : existing.price,
      compareAtPrice: body.compareAtPrice !== undefined
        ? body.compareAtPrice ? Number(body.compareAtPrice) : null
        : existing.compareAtPrice,
      stockQuantity: parsedStock,
      pieceCount: parsedPieceCount,
      primaryImageUrl: body.primaryImage ?? existing.primaryImageUrl,
      colors: body.colors !== undefined
        ? (Array.isArray(body.colors)
          ? body.colors.filter((color: unknown) => typeof color === 'string' && /^#[0-9A-Fa-f]{6}$/.test(color))
          : [])
        : existing.colors,
      yarnType: body.yarnType !== undefined ? limitedText(body.yarnType, 100) || null : existing.yarnType,
      makingTime: body.makingTime !== undefined ? limitedText(body.makingTime, 50) || null : existing.makingTime,
      material: body.material !== undefined ? limitedText(body.material, 100) || null : existing.material,
      giftWrapPrice: body.giftWrapPrice !== undefined ? Number(body.giftWrapPrice) : existing.giftWrapPrice,
      giftWrapDescription: body.giftWrapDesc ?? existing.giftWrapDescription,
      isFeatured: body.isFeatured !== undefined ? Boolean(body.isFeatured) : existing.isFeatured,
      isBestSeller: body.isBestSeller !== undefined ? Boolean(body.isBestSeller) : existing.isBestSeller,
      isNewArrival: body.isNewArrival !== undefined ? Boolean(body.isNewArrival) : existing.isNewArrival,
      isPersonalized: body.isPersonalized !== undefined ? Boolean(body.isPersonalized) : existing.isPersonalized,
      seoTitle: body.seoTitle !== undefined ? limitedText(body.seoTitle, 60) || null : existing.seoTitle,
      seoDescription: body.seoDescription !== undefined ? limitedText(body.seoDescription, 160) || null : existing.seoDescription,
      seoKeywords: body.seoKeywords !== undefined ? body.seoKeywords : existing.seoKeywords,
      canonicalUrl: body.canonicalUrl !== undefined ? body.canonicalUrl : existing.canonicalUrl,
      ogTitle: body.ogTitle !== undefined ? body.ogTitle : existing.ogTitle,
      ogDescription: body.ogDescription !== undefined ? body.ogDescription : existing.ogDescription,
      ogImageUrl: body.ogImage !== undefined ? body.ogImage : existing.ogImageUrl,
      twitterTitle: body.twitterTitle !== undefined ? body.twitterTitle : existing.twitterTitle,
      twitterDescription: body.twitterDescription !== undefined ? body.twitterDescription : existing.twitterDescription,
      twitterImageUrl: body.twitterImage !== undefined ? body.twitterImage : existing.twitterImageUrl,
      indexable: body.indexable !== undefined ? Boolean(body.indexable) : existing.indexable,
      structuredContent: body.structuredContent !== undefined ? body.structuredContent : existing.structuredContent,
    };

    let updated = await prisma.$transaction(async (tx: any) => {
      const stockDelta = Math.max(0, parsedStock) - existing.stockQuantity;
      const saved = await tx.product.update({
        where: { id },
        data: {
          ...baseUpdate,
          stockQuantity: Math.max(0, parsedStock),
          ...(body.categoryId ? { categories: { connect: { id: body.categoryId } } } : {}),
        },
        include: { categories: true, product_media: { orderBy: { position: 'asc' } } },
      });

      if (stockDelta !== 0) {
        await tx.inventoryMovement.create({
          data: {
            productId: id,
            movementType: stockDelta > 0 ? 'PURCHASE' : 'ADJUSTMENT',
            quantity: Math.abs(stockDelta),
            previousStock: existing.stockQuantity,
            newStock: Math.max(0, parsedStock),
            idempotencyKey: `adjustment:${id}:${existing.updatedAt?.toISOString?.() || existing.updatedAt}:${Math.max(0, parsedStock)}:${stockDelta}`,
            note: stockDelta > 0 ? 'Stock purchased / quantity added' : 'Stock quantity adjusted',
          },
        }).catch((error: any) => {
          if (!String(error?.message || '').includes('Unique constraint')) throw error;
        });
      }
      return saved;
    });

    if (Array.isArray(body.media)) {
      await prisma.$transaction(async (tx: any) => {
        await tx.productMedia.deleteMany({ where: { productId: id } });
        if (body.media.length > 0) {
          await tx.productMedia.createMany({
            data: body.media
              .filter((item: any) => item?.url && (item.type === 'image' || item.type === 'video'))
              .map((item: any, index: number) => ({
                productId: id,
                mediaType: item.type === 'video' ? 'VIDEO' : 'IMAGE',
                url: String(item.url),
                googleDriveFileId: item.fileId ? String(item.fileId) : null,
                name: item.name ? String(item.name) : null,
                position: Number.isInteger(item.position) ? item.position : index + 1,
              })),
          });
        }
      });

      updated = await prisma.product.findUnique({
        where: { id },
        include: { categories: true, product_media: { orderBy: { position: 'asc' } } },
      }) as any;
    }

    return NextResponse.json({ success: true, product: updated });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const existing = await prisma.product.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: 'Product not found' }, { status: 404 });
    }

    await prisma.$transaction(async (tx: any) => {
      await tx.order_items.deleteMany({ where: { product_id: id } });
      await tx.product.delete({ where: { id } });
    });

    const content = (existing.structuredContent as { media?: Array<{ fileId?: string }> }) || {};
    const media = Array.isArray(content.media) ? content.media : [];
    for (const item of media) {
      if (item.fileId) {
        await deleteFileFromDrive(item.fileId).catch(() => {});
      }
    }

    return NextResponse.json({ success: true });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to delete product';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
