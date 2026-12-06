import React, { cache } from 'react';
import Link from 'next/link';
import { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { prisma } from '@/lib/prisma';
import AnnouncementBar from '@/components/announcement-bar/AnnouncementBar';
import Navbar from '@/components/navbar/Navbar';
import Footer from '@/components/footer/Footer';
import WhatsAppFloat from '@/components/whatsapp/WhatsAppFloat';
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  ChevronRight,
  Clock,
  Heart,
  List,
  MessageCircle,
  Scissors,
  Share2,
  ShoppingBag,
  Tag,
  User,
} from 'lucide-react';
import styles from './BlogDetail.module.css';

export const revalidate = 60;

interface PageProps {
  params: Promise<{ slug: string }>;
}

const SITE = 'https://crochet.ditvi.org';
const longDate = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'long', year: 'numeric' });
const shortDate = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });

/* ---------- Data (cache() dedupes the query between metadata and page) ---------- */

const getBlog = cache(async (slug: string) => {
  try {
    return await prisma.blog.findUnique({
      where: { slug },
      select: {
        slug: true,
        title: true,
        summary: true,
        content: true,
        imageUrl: true,
        author: true,
        tags: true,
        status: true,
        createdAt: true,
      },
    });
  } catch (err) {
    console.error('Error fetching blog detail:', err);
    return null;
  }
});

async function getRelated(slug: string) {
  try {
    return await prisma.blog.findMany({
      where: { status: 'ACTIVE', NOT: { slug } },
      orderBy: { createdAt: 'desc' },
      take: 3,
      select: { id: true, slug: true, title: true, imageUrl: true, createdAt: true },
    });
  } catch {
    return [];
  }
}

/* ---------- Content parsing (plain text with ###, - and 1. markers) ---------- */

type Block =
  | { type: 'h'; id: string; text: string }
  | { type: 'ul' | 'ol'; items: string[] }
  | { type: 'p'; text: string };

function parseContent(content: string): Block[] {
  const blocks: Block[] = [];
  let h = 0;

  for (const raw of content.split('\n\n')) {
    const t = raw.trim();
    if (!t) continue;

    const heading = t.match(/^#{2,3}\s+(.*)$/);
    if (heading) {
      blocks.push({ type: 'h', id: `section-${++h}`, text: heading[1] });
    } else if (t.startsWith('- ')) {
      blocks.push({ type: 'ul', items: t.split('\n').map((l) => l.replace(/^-\s+/, '')) });
    } else if (/^\d+\.\s/.test(t)) {
      blocks.push({ type: 'ol', items: t.split('\n').map((l) => l.replace(/^\d+\.\s+/, '')) });
    } else {
      blocks.push({ type: 'p', text: t });
    }
  }
  return blocks;
}

/* ---------- Metadata ---------- */

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const blog = await getBlog(slug);

  if (!blog) {
    return {
      title: 'Article Not Found | Ditvi Crochet',
      description: 'The article you are looking for could not be found.',
    };
  }

  const url = `${SITE}/blog/${blog.slug}`;
  const cleanSummary = String(blog.summary || blog.title).replace(/\s+/g, ' ').trim();
  const metaDescription = cleanSummary.length > 160
    ? `${cleanSummary.slice(0, 159).replace(/\s+\S*$/, '')}…`
    : cleanSummary.length >= 120
      ? cleanSummary
      : `${cleanSummary} Read practical crochet ideas, handmade gift inspiration and studio guidance from Ditvi Crochet.`.slice(0, 160);
  const ogDescription = cleanSummary.length > 125
    ? `${cleanSummary.slice(0, 124).replace(/\s+\S*$/, '')}…`
    : cleanSummary.length >= 110
      ? cleanSummary
      : `${cleanSummary} Explore gift ideas and handmade guidance from Ditvi Crochet.`.slice(0, 125);
  const image = blog.imageUrl || `${SITE}/og-image.webp`;

  return {
    title: `${blog.title} | Ditvi Crochet`,
    description: metaDescription,
    alternates: { canonical: url },
    openGraph: {
      title: blog.title,
      description: ogDescription,
      url,
      siteName: 'Ditvi Crochet',
      type: 'article',
      publishedTime: new Date(blog.createdAt).toISOString(),
      images: [{ url: image, width: 1200, height: 630, alt: blog.title }],
    },
    twitter: {
      card: 'summary_large_image',
      title: blog.title,
      description: ogDescription,
      images: [image],
    },
  };
}

/* ---------- Static SVG decor (server-rendered, no JS) ---------- */

function StitchField() {
  return (
    <svg className={styles.stitchField} aria-hidden="true" focusable="false">
      <defs>
        <pattern id="post-v-stitch" width="26" height="30" patternUnits="userSpaceOnUse">
          <path d="M4 4 L13 24 L22 4" fill="none" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill="url(#post-v-stitch)" />
    </svg>
  );
}

function YarnBall({ className = '' }: { className?: string }) {
  return (
    <svg className={`${styles.ball} ${className}`} viewBox="0 0 120 120" aria-hidden="true" focusable="false">
      <circle className={styles.ballBody} cx="60" cy="60" r="48" />
      <g className={styles.ballLines}>
        <path d="M20 46 C48 28 84 30 104 54" />
        <path d="M14 66 C44 48 86 50 108 74" />
        <path d="M26 88 C52 70 84 72 96 92" />
        <path d="M44 16 C28 48 32 82 52 104" />
        <path d="M74 14 C58 46 62 80 80 104" />
      </g>
    </svg>
  );
}

function Flower({ className = '' }: { className?: string }) {
  return (
    <svg className={`${styles.flower} ${className}`} viewBox="0 0 200 200" aria-hidden="true" focusable="false">
      <g className={styles.petals}>
        <circle cx="100" cy="46" r="34" />
        <circle cx="152" cy="84" r="34" />
        <circle cx="132" cy="144" r="34" />
        <circle cx="68" cy="144" r="34" />
        <circle cx="48" cy="84" r="34" />
      </g>
      <circle className={styles.flowerCore} cx="100" cy="100" r="26" />
    </svg>
  );
}

function ThreadDivider() {
  return (
    <svg className={styles.divider} viewBox="0 0 600 24" preserveAspectRatio="none" aria-hidden="true" focusable="false">
      <path
        className={styles.dividerPath}
        d="M0 12 C40 0 80 24 120 12 C160 0 200 24 240 12 C280 0 320 24 360 12 C400 0 440 24 480 12 C520 0 560 24 600 12"
      />
    </svg>
  );
}

/* ---------- Page ---------- */

export default async function BlogDetailPage({ params }: PageProps) {
  const { slug } = await params;
  const blog = await getBlog(slug);

  if (!blog || (blog.status && blog.status !== 'ACTIVE')) {
    notFound();
  }

  const related = await getRelated(blog.slug);

  const tags = (blog.tags ?? '')
    .split(',')
    .map((t: string) => t.trim())
    .filter(Boolean)
    .slice(0, 4);
  const tagList = tags.length ? tags : ['Crochet'];

  const blocks = blog.content ? parseContent(blog.content) : [];
  const headings = blocks.filter((b): b is Extract<Block, { type: 'h' }> => b.type === 'h');

  const words = (blog.content ?? blog.summary ?? '').trim().split(/\s+/).filter(Boolean).length;
  const minutes = Math.max(1, Math.round(words / 200));

  const url = `${SITE}/blog/${blog.slug}`;
  const shareHref = `https://wa.me/?text=${encodeURIComponent(`${blog.title} ${url}`)}`;
  const author = blog.author || 'Ditvi Crochet';

  const jsonLd = JSON.stringify({
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: blog.title,
    description: blog.summary ?? undefined,
    image: blog.imageUrl || undefined,
    author: { '@type': 'Person', name: author },
    publisher: { '@type': 'Organization', name: 'Ditvi Crochet', url: SITE },
    datePublished: new Date(blog.createdAt).toISOString(),
    mainEntityOfPage: url,
  });

  return (
    <div className={styles.wrapper}>
      <StitchField />
      <div className={styles.progress} aria-hidden="true" />
      <AnnouncementBar />
      <Navbar />

      <main className={styles.main}>
        <nav className={styles.breadcrumb} aria-label="Breadcrumb">
          <Link href="/">Home</Link>
          <ChevronRight size={14} className={styles.crumbSep} aria-hidden="true" />
          <Link href="/blog">Blog</Link>
          <ChevronRight size={14} className={styles.crumbSep} aria-hidden="true" />
          <span className={styles.crumbCurrent} aria-current="page">
            {blog.title}
          </span>
        </nav>

        <article className={styles.article}>
          <header className={styles.header}>
            <YarnBall className={styles.headerBall} />

            <ul className={styles.tagRow} aria-label="Topics">
              {tagList.map((t: string) => (
                <li key={t} className={styles.tagBadge}>
                  <Tag size={12} aria-hidden="true" />
                  <span>{t}</span>
                </li>
              ))}
            </ul>

            <h1 className={styles.title}>{blog.title}</h1>
            {blog.summary && <p className={styles.summary}>{blog.summary}</p>}

            <div className={styles.metaRow}>
              <span className={styles.metaItem}>
                <User size={15} aria-hidden="true" />
                <span>
                  By <strong>{author}</strong>
                </span>
              </span>
              <span className={styles.metaItem}>
                <Calendar size={15} aria-hidden="true" />
                <time dateTime={new Date(blog.createdAt).toISOString()}>{longDate.format(new Date(blog.createdAt))}</time>
              </span>
              <span className={styles.metaItem}>
                <Clock size={15} aria-hidden="true" />
                <span>{minutes} min read</span>
              </span>
              <a href={shareHref} target="_blank" rel="noopener noreferrer" className={styles.shareBtn}>
                <Share2 size={15} aria-hidden="true" />
                <span>Share on WhatsApp</span>
              </a>
            </div>
          </header>

          {blog.imageUrl && (
            <figure className={styles.figure}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={blog.imageUrl}
                alt={blog.title}
                className={styles.heroImage}
                width={1200}
                height={675}
                loading="eager"
                decoding="async"
                fetchPriority="high"
              />
            </figure>
          )}

          <div className={styles.body}>
            {headings.length >= 2 && (
              <details className={styles.toc} open>
                <summary className={styles.tocSummary}>
                  <List size={16} aria-hidden="true" />
                  <span>In this article</span>
                </summary>
                <ol className={styles.tocList}>
                  {headings.map((h) => (
                    <li key={h.id}>
                      <a href={`#${h.id}`} className={styles.tocLink}>
                        {h.text}
                      </a>
                    </li>
                  ))}
                </ol>
              </details>
            )}

            {blocks.length === 0 && blog.summary && <p className={styles.paragraph}>{blog.summary}</p>}

            {blocks.map((b, i) => {
              if (b.type === 'h') {
                return (
                  <h2 key={i} id={b.id} className={styles.heading}>
                    {b.text}
                  </h2>
                );
              }
              if (b.type === 'ul') {
                return (
                  <ul key={i} className={styles.list}>
                    {b.items.map((it, j) => (
                      <li key={j}>{it}</li>
                    ))}
                  </ul>
                );
              }
              if (b.type === 'ol') {
                return (
                  <ol key={i} className={styles.list}>
                    {b.items.map((it, j) => (
                      <li key={j}>{it}</li>
                    ))}
                  </ol>
                );
              }
              if (b.type === 'p') {
                return (
                  <p key={i} className={styles.paragraph}>
                    {b.text}
                  </p>
                );
              }
              return null;
            })}

            <aside className={styles.careTip}>
              <span className={styles.careIcon}>
                <Scissors size={22} aria-hidden="true" />
              </span>
              <div>
                <h3 className={styles.careTitle}>Care tip for crochet</h3>
                <p className={styles.careText}>
                  Spot clean or hand wash gently in cool water, then dry flat in the shade. Avoid wringing or hanging
                  wet pieces so the stitches keep their shape.
                </p>
              </div>
            </aside>

            <ThreadDivider />

            <section className={styles.cta} aria-labelledby="post-cta-title">
              <Flower className={styles.ctaFlower} />
              <div className={styles.ctaText}>
                <h2 id="post-cta-title" className={styles.ctaHeading}>
                  Find your next handmade piece
                </h2>
                <p className={styles.ctaSub}>
                  Browse crochet keychains, bookmarks, flowers, bags and toys, or ask us for a custom colour.
                </p>
              </div>
              <div className={styles.ctaButtons}>
                <Link href="/shop" className={styles.ctaBtn}>
                  <ShoppingBag size={18} aria-hidden="true" />
                  <span>Shop crochet</span>
                </Link>
                <Link href="/contact" className={styles.ctaBtnGhost}>
                  <MessageCircle size={18} aria-hidden="true" />
                  <span>Ask for a custom piece</span>
                </Link>
              </div>
            </section>
          </div>
        </article>

        {related.length > 0 && (
          <section className={styles.related} aria-labelledby="related-title">
            <h2 id="related-title" className={styles.relatedHeading}>
              <Heart size={20} aria-hidden="true" />
              <span>Keep reading</span>
            </h2>
            <div className={styles.relatedGrid}>
              {related.map((r: {
                id: string;
                slug: string;
                title: string;
                imageUrl: string | null;
                createdAt: Date | string;
              }) => (
                <Link key={r.id} href={`/blog/${r.slug}`} className={styles.relatedCard}>
                  <div className={styles.relatedImage}>
                    {r.imageUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={r.imageUrl} alt="" width={600} height={375} loading="lazy" decoding="async" />
                    ) : (
                      <span className={styles.relatedFallback} aria-hidden="true">
                        <Heart size={28} />
                      </span>
                    )}
                  </div>
                  <div className={styles.relatedBody}>
                    <span className={styles.relatedDate}>{shortDate.format(new Date(r.createdAt))}</span>
                    <h3 className={styles.relatedTitle}>{r.title}</h3>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}

        <div className={styles.backRow}>
          <Link href="/blog" className={styles.backBtn}>
            <ArrowLeft size={16} aria-hidden="true" />
            <span>All articles</span>
          </Link>
          <Link href="/shop" className={styles.backBtn}>
            <span>Shop handmade crochet</span>
            <ArrowRight size={16} aria-hidden="true" />
          </Link>
        </div>

        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd }} />
      </main>

      <Footer />
      <WhatsAppFloat />
    </div>
  );
}