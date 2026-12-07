import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { cookies } from 'next/headers';
import jwt from 'jsonwebtoken';

const JWT_SECRET = process.env.JWT_SECRET || 'ditvi-crochet_admin_jwt_secret_token_2026';

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const productId = searchParams.get('productId');
    const slug = searchParams.get('slug');

    let targetProductId = productId;
    if (!targetProductId && slug) {
      const prod = await prisma.product.findUnique({ where: { slug }, select: { id: true } });
      if (prod) targetProductId = prod.id;
    }

    if (!targetProductId) {
      return NextResponse.json({ error: 'productId or slug required' }, { status: 400 });
    }

    const reviews = await prisma.review.findMany({
      where: { product_id: targetProductId },
      orderBy: { created_at: 'desc' },
      include: {
        users: { select: { name: true } },
      },
    });

    const totalReviews = reviews.length;
    const averageRating = totalReviews > 0
      ? Number((reviews.reduce((acc: number, r: any) => acc + r.rating, 0) / totalReviews).toFixed(1))
      : 0;

    return NextResponse.json({
      success: true,
      reviews,
      totalReviews,
      averageRating,
    });
  } catch (error: any) {
    console.error('Error fetching reviews:', error);
    return NextResponse.json({ error: error.message || 'Failed to fetch reviews' }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get('customer_token')?.value || cookieStore.get('token')?.value;

    let verifiedUserId: string | undefined = undefined;
    let verifiedUserEmail: string | undefined = undefined;
    let authorName: string = 'Verified Customer';

    if (token) {
      try {
        const decoded = jwt.verify(token, JWT_SECRET) as any;
        const lookupId = decoded?.userId || decoded?.id;
        if (lookupId && typeof lookupId === 'string') {
          const user = await prisma.user.findUnique({ where: { id: lookupId } });
          if (user) {
            verifiedUserId = user.id;
            verifiedUserEmail = user.email;
            authorName = user.name;
          }
        }
      } catch {
        // token invalid or expired
      }
    }

    const body = await req.json();
    const { productId, rating, comment, title, orderNumber } = body;

    if (!verifiedUserId) {
      return NextResponse.json({ error: 'Please log in to submit a review.' }, { status: 401 });
    }

    if (!productId || typeof productId !== 'string') {
      return NextResponse.json({ error: 'Product ID is required' }, { status: 400 });
    }

    const numericRating = Number(rating);
    if (!Number.isInteger(numericRating) || numericRating < 1 || numericRating > 5) {
      return NextResponse.json({ error: 'Rating must be a whole number between 1 and 5' }, { status: 400 });
    }

    const cleanComment = typeof comment === 'string' ? comment.trim() : '';
    if (cleanComment.length < 5 || cleanComment.length > 2000) {
      return NextResponse.json({ error: 'Review text must be between 5 and 2000 characters' }, { status: 400 });
    }

    const cleanTitle = typeof title === 'string' ? title.trim().slice(0, 150) : '';

    const product = await prisma.product.findUnique({
      where: { id: productId },
      select: { id: true },
    });
    if (!product) {
      return NextResponse.json({ error: 'Product not found' }, { status: 404 });
    }

    const existingReview = await prisma.review.findFirst({
      where: { product_id: productId, user_id: verifiedUserId },
      select: { id: true },
    });
    if (existingReview) {
      return NextResponse.json({ error: 'You have already reviewed this product.' }, { status: 409 });
    }

    const deliveredOrder = await prisma.order.findFirst({
      where: {
        OR: [
          {
            user_id: verifiedUserId,
            status: 'DELIVERED',
            order_items: {
              some: {
                product_id: productId,
              },
            },
          },
          ...(typeof orderNumber === 'string' && orderNumber.trim()
            ? [{
                order_number: orderNumber.trim(),
                status: 'DELIVERED',
                order_items: {
                  some: {
                    product_id: productId,
                  },
                },
              }]
            : []),
        ],
      },
      select: {
        id: true,
        order_number: true,
        status: true,
        delivered_at: true,
      },
    });

    if (!deliveredOrder) {
      return NextResponse.json(
        { error: 'You can only review this product after purchasing it and receiving a delivered order.' },
        { status: 403 }
      );
    }

    const verifiedOrderItem = await prisma.orderItem.findFirst({
      where: {
        order_id: deliveredOrder.id,
        product_id: productId,
      },
      select: { id: true },
    });

    const newReview = await prisma.review.create({
      data: {
        product_id: productId,
        user_id: verifiedUserId,
        order_item_id: verifiedOrderItem?.id || null,
        author: authorName,
        rating: numericRating,
        title: cleanTitle,
        comment: cleanComment,
        is_verified_purchase: true,
        is_approved: true,
      },
    });

    const allReviews = await prisma.review.findMany({
      where: { product_id: productId, is_approved: true },
      select: { rating: true },
    });
    const newCount = allReviews.length;
    const newAvg = newCount > 0
      ? Number((allReviews.reduce((sum: number, r: any) => sum + r.rating, 0) / newCount).toFixed(1))
      : 0;

    await prisma.product.update({
      where: { id: productId },
      data: {
        rating: newAvg,
        review_count: newCount,
      },
    });

    return NextResponse.json({
      success: true,
      review: newReview,
      averageRating: newAvg,
      reviewCount: newCount,
    });
  } catch (error: any) {
    console.error('Error submitting review:', error);
    return NextResponse.json({ error: error.message || 'Failed to submit review' }, { status: 500 });
  }
}
