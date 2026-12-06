import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { deleteFileFromDrive } from '@/lib/google-drive';

export async function GET() {
  try {
    const blogs = await prisma.blog.findMany({
      orderBy: { created_at: 'desc' },
    });
    const normalized = blogs.map((blog: any) => ({
      ...blog,
      summary: blog.excerpt || '',
      imageUrl: blog.featured_image_url || '',
      tags: 'Crochet Guides',
      published: blog.status === 'ACTIVE',
      createdAt: blog.created_at,
    }));
    return NextResponse.json({ success: true, blogs: normalized });
  } catch (error: any) {
    console.error('Error fetching blogs:', error);
    return NextResponse.json({ error: error.message || 'Failed to fetch blogs' }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { title, summary, content, imageUrl, author, tags, published } = body;

    if (!title || !summary) {
      return NextResponse.json({ error: 'Title and summary are required' }, { status: 400 });
    }

    const baseSlug = title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)+/g, '');
    const slug = `${baseSlug}-${Date.now().toString().slice(-4)}`;

    const newBlog = await prisma.blog.create({
      data: {
        title: String(title).trim(),
        slug,
        excerpt: String(summary).trim(),
        content: content ? String(content).trim() : String(summary).trim(),
        featured_image_url: imageUrl || 'https://images.unsplash.com/photo-1611591475847-f8eec4a022b7?auto=format&fit=crop&w=800&q=80',
        author: author?.trim() || 'Ditvi Crochet',
        seo_title: String(title).trim().slice(0, 255),
        seo_description: String(summary).trim().slice(0, 160),
        canonical_url: null,
        status: published !== false ? 'ACTIVE' : 'DRAFT',
        published_at: published !== false ? new Date() : null,
      },
    });

    const normalized = {
      ...newBlog,
      summary: newBlog.excerpt,
      imageUrl: newBlog.featured_image_url,
      tags: tags?.trim() || 'Crochet Guides',
      published: newBlog.status === 'ACTIVE',
      createdAt: newBlog.created_at,
    };

    return NextResponse.json({ success: true, blog: normalized });
  } catch (error: any) {
    console.error('Error creating blog:', error);
    return NextResponse.json({ error: error.message || 'Failed to create blog' }, { status: 500 });
  }
}
