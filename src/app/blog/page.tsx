import React from 'react';
import Link from 'next/link';
import { Metadata } from 'next';
import { prisma } from '@/lib/prisma';
import AnnouncementBar from '@/components/announcement-bar/AnnouncementBar';
import Navbar from '@/components/navbar/Navbar';
import Footer from '@/components/footer/Footer';
import WhatsAppFloat from '@/components/whatsapp/WhatsAppFloat';
import { ArrowRight, BookOpen, ShoppingBag } from 'lucide-react';
import BlogExplorer, { BlogPost } from './BlogClient';
import { FlowerMotif, StitchField, ThreadWave, YarnBall } from './BlogDecor';
import styles from './BlogList.module.css';

export const revalidate = 60;

export const metadata: Metadata = {
  title: 'Crochet Blog: Gift Ideas, Yarn Tips and Care | Ditvi Crochet',
  description:
    'Read crochet gift ideas, yarn and colour tips, and care guides from Ditvi Crochet, a handmade crochet brand in Indore, India.',
  alternates: { canonical: 'https://crochet.ditvi.org/blog' },
  openGraph: {
    title: 'Crochet Blog | Ditvi Crochet',
    description: 'Gift ideas, yarn tips and care guides from our handmade crochet studio in Indore.',
    url: 'https://crochet.ditvi.org/blog',
    siteName: 'Ditvi Crochet',
    type: 'website',
  },
};

const dateFormat = new Intl.DateTimeFormat('en-IN', { month: 'short', day: 'numeric', year: 'numeric' });

export default async function BlogListingPage() {
  let posts: BlogPost[] = [];

  try {
    // Select only what the listing needs to keep the payload and memory small.
    const rows = await prisma.blog.findMany({
      where: { status: 'ACTIVE' },
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        slug: true,
        title: true,
        summary: true,
        imageUrl: true,
        author: true,
        tags: true,
        createdAt: true,
      },
    });

    posts = rows.map((b: {
      id: string;
      slug: string;
      title: string;
      summary: string | null;
      imageUrl: string | null;
      author: string | null;
      tags: string | null;
      createdAt: Date | string;
    }) => ({
      id: b.id,
      slug: b.slug,
      title: b.title,
      summary: b.summary ?? '',
      imageUrl: b.imageUrl ?? '',
      author: b.author ?? 'Ditvi Crochet',
      dateLabel: dateFormat.format(new Date(b.createdAt)),
      tags: (b.tags ?? '')
        .split(',')
        .map((t: string) => t.trim())
        .filter(Boolean)
        .slice(0, 3),
    }));
  } catch (err) {
    console.error('Error fetching blogs in BlogListingPage:', err);
    posts = [];
  }

  // Most-used tags become filter chips.
  const counts = new Map<string, number>();
  for (const p of posts) for (const t of p.tags) counts.set(t, (counts.get(t) ?? 0) + 1);
  const topTags = [...counts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8)
    .map(([t]) => t);

  return (
    <div className={styles.wrapper}>
      <StitchField />
      <AnnouncementBar />
      <Navbar />

      <main className={styles.main}>
        <section className={styles.hero} aria-labelledby="blog-title">
          <div className={styles.heroText}>
            <p className={styles.heroBadge}>
              <BookOpen size={14} aria-hidden="true" />
              <span>The Ditvi Crochet blog</span>
            </p>
            <h1 id="blog-title" className={styles.title}>
              Crochet stories, ideas and care tips
            </h1>
            <p className={styles.subtitle}>
              Gift ideas, colour and yarn advice, and care guides from our handmade crochet studio in Indore.
            </p>
            <div className={styles.heroButtons}>
              <Link href="/shop" className={styles.primaryBtn}>
                <ShoppingBag size={18} aria-hidden="true" />
                <span>Shop crochet</span>
              </Link>
              <Link href="/about" className={styles.secondaryBtn}>
                <span>About our studio</span>
                <ArrowRight size={16} aria-hidden="true" />
              </Link>
            </div>
          </div>

          <div className={styles.heroArt} aria-hidden="true">
            <FlowerMotif />
            <YarnBall className={styles.heroBall} />
          </div>
          <ThreadWave className={styles.heroThread} />
        </section>

        <BlogExplorer posts={posts} topTags={topTags} />
      </main>

      <Footer />
      <WhatsAppFloat />
    </div>
  );
}