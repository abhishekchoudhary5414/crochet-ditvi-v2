import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { deleteFileFromDrive } from '@/lib/google-drive';

export async function PUT(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await req.json();

    const existing = await prisma.blog.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: 'Blog article not found' }, { status: 404 });
    }

    const updated = await prisma.blog.update({
      where: { id },
      data: {
        title: body.title !== undefined ? String(body.title).trim() : existing.title,
        excerpt: body.summary !== undefined ? String(body.summary).trim() : existing.excerpt,
        content: body.content !== undefined ? String(body.content).trim() : existing.content,
        featured_image_url: body.imageUrl !== undefined ? body.imageUrl : existing.featured_image_url,
        author: body.author !== undefined ? String(body.author).trim() : existing.author,
        seo_title: body.title !== undefined ? String(body.title).trim().slice(0, 255) : existing.seo_title,
        seo_description: body.summary !== undefined ? String(body.summary).trim().slice(0, 160) : existing.seo_description,
        status: body.published !== undefined
          ? (body.published ? 'ACTIVE' : 'DRAFT')
          : existing.status,
        published_at: body.published !== undefined
          ? (body.published ? (existing.published_at || new Date()) : null)
          : existing.published_at,
      },
    });

    const normalized = {
      ...updated,
      summary: updated.excerpt || '',
      imageUrl: updated.featured_image_url || '',
      tags: body.tags?.trim() || 'Crochet Guides',
      published: updated.status === 'ACTIVE',
      createdAt: updated.created_at,
    };

    return NextResponse.json({ success: true, blog: normalized });
  } catch (error: any) {
    console.error('Error updating blog:', error);
    return NextResponse.json({ error: error.message || 'Failed to update blog' }, { status: 500 });
  }
}

export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const existing = await prisma.blog.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: 'Blog article not found' }, { status: 404 });
    }

    // Try deleting Drive file if it's stored on Drive
    if (existing.featured_image_url && existing.featured_image_url.includes('googleusercontent.com/d/')) {
      const match = existing.featured_image_url.match(/\/d\/([a-zA-Z0-9_-]+)/);
      if (match && match[1]) {
        await deleteFileFromDrive(match[1]).catch(() => {});
      }
    }

    await prisma.blog.delete({ where: { id } });

    return NextResponse.json({ success: true, message: 'Article deleted successfully' });
  } catch (error: any) {
    console.error('Error deleting blog:', error);
    return NextResponse.json({ error: error.message || 'Failed to delete blog' }, { status: 500 });
  }
}
