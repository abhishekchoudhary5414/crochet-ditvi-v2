import bcrypt from 'bcryptjs';
import { prisma } from './prisma';

/** Seed the Ditvi Crochet store with handmade crochet catalogue data. */
export async function seedDitviCrochetStore() {
  const prodCount = await prisma.product.count();
  if (prodCount >= 12) return;

  const categoriesData = [
    {
      name: 'Crochet Keychains',
      slug: 'crochet-keychains',
      description: 'Handmade crochet keychains and bag charms in soft yarn.',
      imageUrl: 'https://images.unsplash.com/photo-1611591475847-f8eec4a022b7?auto=format&fit=crop&w=400&q=80',
    },
    {
      name: 'Crochet Bookmarks',
      slug: 'crochet-bookmarks',
      description: 'Handmade flower and character bookmarks for book lovers.',
      imageUrl: 'https://images.unsplash.com/photo-1535632066927-ab7c9ab60908?auto=format&fit=crop&w=400&q=80',
    },
    {
      name: 'Crochet Flowers',
      slug: 'crochet-flowers',
      description: 'Handmade crochet flowers for gifts, decor and keepsakes.',
      imageUrl: 'https://images.unsplash.com/photo-1515562141207-7a88fb7ce338?auto=format&fit=crop&w=400&q=80',
    },
    {
      name: 'Crochet Bags',
      slug: 'crochet-bags',
      description: 'Handmade crochet bags and pouches crafted with quality yarn.',
      imageUrl: 'https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?auto=format&fit=crop&w=400&q=80',
    },
    {
      name: 'Crochet Toys',
      slug: 'crochet-toys',
      description: 'Soft handmade amigurumi toys and gifts.',
      imageUrl: 'https://images.unsplash.com/photo-1602751584552-8ba73aad10e1?auto=format&fit=crop&w=400&q=80',
    },
    {
      name: 'Custom Crochet Gifts',
      slug: 'custom-crochet-gifts',
      description: 'Personalised crochet gifts made in selected colours and styles.',
      imageUrl: 'https://images.unsplash.com/photo-1600003014755-ba31aa59c4b6?auto=format&fit=crop&w=400&q=80',
    },
  ];

  const categoryMap: Record<string, string> = {};
  for (const category of categoriesData) {
    const created = await prisma.category.upsert({
      where: { slug: category.slug },
      update: {
        name: category.name,
        description: category.description,
        imageUrl: category.imageUrl,
      },
      create: category,
    });
    categoryMap[category.slug] = created.id;
  }

  const products = [
    {
      name: 'Ember Bloom Crochet Rose Keychain', slug: 'ember-bloom-crochet-rose-keychain',
      shortDescription: 'A handmade crochet rose keychain with soft yarn petals and a sturdy ring.',
      description: 'The Ember Bloom rose keychain is crocheted by hand using soft milk-cotton yarn. It is finished with a secure keyring and makes a thoughtful everyday gift.',
      price: 49, compareAtPrice: 149, sku: 'DITVI-ROSE-KEYCHAIN-01',
      categorySlug: 'crochet-keychains', material: 'Soft Milk Cotton Yarn', stockQuantity: 45, pieceCount: 1,
      isFeatured: true, isBestSeller: true, rating: 4.9, reviewCount: 128,
    },
    {
      name: 'Sunshine Daisy Crochet Keychain', slug: 'sunshine-daisy-crochet-keychain',
      shortDescription: 'A bright handmade daisy keychain crafted with soft yellow yarn.',
      description: 'A cheerful crochet daisy keychain with hand-finished petals and a durable metal ring. Available in selected gift colours.',
      price: 59, compareAtPrice: 179, sku: 'DITVI-DAISY-KEYCHAIN-02',
      categorySlug: 'crochet-keychains', material: 'Soft Acrylic and Cotton Yarn', stockQuantity: 40, pieceCount: 1,
      isFeatured: true, isBestSeller: true, rating: 4.8, reviewCount: 94,
    },
    {
      name: 'Sunflower Crochet Bookmark', slug: 'sunflower-crochet-bookmark',
      shortDescription: 'A handmade sunflower bookmark for gifts and everyday reading.',
      description: 'This flat crochet sunflower bookmark is lightweight, durable and carefully finished. It makes a useful and thoughtful gift for book lovers.',
      price: 79, compareAtPrice: 199, sku: 'DITVI-SUNFLOWER-BOOKMARK-03',
      categorySlug: 'crochet-bookmarks', material: 'Soft Cotton Yarn', stockQuantity: 35, pieceCount: 1,
      isFeatured: true, isBestSeller: true, rating: 4.9, reviewCount: 78,
    },
    {
      name: 'Red Rose Crochet Bookmark', slug: 'red-rose-crochet-bookmark',
      shortDescription: 'A handmade red rose bookmark created stitch by stitch.',
      description: 'A delicate crochet rose bookmark in soft yarn, designed to mark pages without damaging paper. Suitable for birthdays and thoughtful gifts.',
      price: 89, compareAtPrice: 219, sku: 'DITVI-ROSE-BOOKMARK-04',
      categorySlug: 'crochet-bookmarks', material: 'Soft Cotton Yarn', stockQuantity: 32, pieceCount: 1,
      isFeatured: true, rating: 4.8, reviewCount: 52,
    },
    {
      name: 'Pastel Crochet Flower Bouquet', slug: 'pastel-crochet-flower-bouquet',
      shortDescription: 'A handmade crochet flower bouquet that stays beautiful.',
      description: 'A set of soft crocheted flowers arranged as a lasting gift bouquet. Colours and flower styles can be customised before making.',
      price: 499, compareAtPrice: 699, sku: 'DITVI-FLOWER-BOUQUET-05',
      categorySlug: 'crochet-flowers', material: 'Soft Milk Cotton Yarn', stockQuantity: 20, pieceCount: 5,
      isFeatured: true, isBestSeller: true, rating: 5, reviewCount: 165,
    },
    {
      name: 'Crochet Flower Hair Clip', slug: 'crochet-flower-hair-clip',
      shortDescription: 'A soft crochet flower hair clip for everyday styling.',
      description: 'A lightweight handmade crochet flower attached to a secure hair clip. Comfortable to wear and suitable for gifting.',
      price: 149, compareAtPrice: 249, sku: 'DITVI-FLOWER-CLIP-06',
      categorySlug: 'crochet-flowers', material: 'Soft Cotton Yarn', stockQuantity: 28, pieceCount: 1,
      isFeatured: true, rating: 4.9, reviewCount: 88,
    },
    {
      name: 'Everyday Crochet Tote Bag', slug: 'everyday-crochet-tote-bag',
      shortDescription: 'A reusable handmade crochet tote bag with comfortable handles.',
      description: 'A practical crochet tote made in soft durable yarn, with a roomy interior and hand-finished handles. Suitable for daily use and gifting.',
      price: 899, compareAtPrice: 1299, sku: 'DITVI-CROCHET-TOTE-07',
      categorySlug: 'crochet-bags', material: 'Durable Cotton Yarn', stockQuantity: 18, pieceCount: 1,
      isFeatured: true, isBestSeller: true, rating: 4.9, reviewCount: 210,
    },
    {
      name: 'Mini Crochet Crossbody Bag', slug: 'mini-crochet-crossbody-bag',
      shortDescription: 'A small handmade crochet crossbody bag for essentials.',
      description: 'A compact crochet crossbody bag made with soft yarn and a sturdy strap. Custom colours are available where noted.',
      price: 699, compareAtPrice: 999, sku: 'DITVI-CROCHET-CROSSBODY-08',
      categorySlug: 'crochet-bags', material: 'Durable Cotton Yarn', stockQuantity: 16, pieceCount: 1,
      isFeatured: true, rating: 4.8, reviewCount: 31,
    },
    {
      name: 'Handmade Crochet Teddy Bear', slug: 'handmade-crochet-teddy-bear',
      shortDescription: 'A soft handmade amigurumi teddy bear for children and gifting.',
      description: 'This crochet teddy bear is handmade with soft hypoallergenic yarn and embroidered details. It is suitable as a cuddly gift when used under appropriate supervision.',
      price: 799, compareAtPrice: 1099, sku: 'DITVI-CROCHET-TEDDY-09',
      categorySlug: 'crochet-toys', material: 'Hypoallergenic Milk Cotton Yarn', stockQuantity: 22, pieceCount: 1,
      isFeatured: true, isNewArrival: true, rating: 5, reviewCount: 47,
    },
    {
      name: 'Crochet Bunny Amigurumi', slug: 'crochet-bunny-amigurumi',
      shortDescription: 'An adorable handmade crochet bunny made in soft yarn.',
      description: 'A hand-crocheted bunny toy with embroidered details and a soft filling. Colour customisation may be available for made-to-order pieces.',
      price: 699, compareAtPrice: 999, sku: 'DITVI-CROCHET-BUNNY-10',
      categorySlug: 'crochet-toys', material: 'Hypoallergenic Milk Cotton Yarn', stockQuantity: 20, pieceCount: 1,
      isFeatured: true, isBestSeller: true, rating: 4.9, reviewCount: 119,
    },
    {
      name: 'Custom Name Crochet Keychain', slug: 'custom-name-crochet-keychain',
      shortDescription: 'A personalised crochet keychain with a custom name or initials.',
      description: 'A made-to-order crochet keychain personalised with the selected name or initials and preferred colours. Confirm spelling and delivery time before ordering.',
      price: 199, compareAtPrice: 299, sku: 'DITVI-CUSTOM-NAME-KEYCHAIN-11',
      categorySlug: 'custom-crochet-gifts', material: 'Soft Milk Cotton Yarn', stockQuantity: 25, pieceCount: 1,
      isPersonalized: true, isNewArrival: true, rating: 5, reviewCount: 84,
    },
    {
      name: 'Personalised Crochet Gift Set', slug: 'personalised-crochet-gift-set',
      shortDescription: 'A custom crochet gift set made for a special occasion.',
      description: 'A made-to-order gift set prepared in selected colours and styles. The included pieces can be discussed through a custom crochet enquiry before checkout.',
      price: 999, compareAtPrice: 1499, sku: 'DITVI-CUSTOM-GIFT-SET-12',
      categorySlug: 'custom-crochet-gifts', material: 'Soft Milk Cotton Yarn', stockQuantity: 12, pieceCount: 3,
      isFeatured: true, isPersonalized: true, rating: 5, reviewCount: 62,
    },
  ];

  for (const item of products) {
    const product = await prisma.product.upsert({
      where: { slug: item.slug },
      update: {},
      create: {
        name: item.name,
        slug: item.slug,
        sku: item.sku,
        shortDescription: item.shortDescription,
        description: item.description,
        price: item.price,
        compareAtPrice: item.compareAtPrice,
        categoryId: categoryMap[item.categorySlug],
        primaryImageUrl: 'https://images.unsplash.com/photo-1611591475847-f8eec4a022b7?auto=format&fit=crop&w=1200&q=80',
        stockQuantity: item.stockQuantity,
        pieceCount: item.pieceCount,
        material: item.material,
        colors: [],
        isFeatured: item.isFeatured ?? false,
        isBestSeller: item.isBestSeller ?? false,
        isNewArrival: item.isNewArrival ?? false,
        isPersonalized: item.isPersonalized ?? false,
        rating: item.rating,
        reviewCount: item.reviewCount,
        seoTitle: `${item.name} | Ditvi Crochet`,
        seoDescription: item.shortDescription,
        seoKeywords: [item.name.toLowerCase(), 'crochet', item.material.toLowerCase()].filter(Boolean),
        canonicalUrl: `https://crochet.ditvi.org/product/${item.slug}`,
        ogTitle: `${item.name} – Handmade Crochet`,
        ogDescription: item.shortDescription,
        structuredContent: {
          specifications: {
            material: item.material,
            yarnType: 'Soft Cotton Yarn',
            makingTime: '3-5 days',
            pieceCount: item.pieceCount,
          },
        },
      },
    });

    await prisma.productMedia.createMany({
      data: [{
        productId: product.id,
        mediaType: 'IMAGE',
        url: 'https://images.unsplash.com/photo-1611591475847-f8eec4a022b7?auto=format&fit=crop&w=1200&q=80',
        altText: item.name,
        name: item.name,
        position: 1,
      }],
      skipDuplicates: true,
    });
  }

  await prisma.user.upsert({
    where: { email: 'crochet.ditvi.org@gmail.com' },
    update: {},
    create: {
      name: 'Ditvi Crochet Admin',
      email: 'crochet.ditvi.org@gmail.com',
      passwordHash: await bcrypt.hash('Admin@Ditvi Crochet2026', 10),
      role: 'ADMIN',
      phone: '+919263767441',
    },
  });

  await prisma.coupons.upsert({
    where: { code: 'DITVI10' },
    update: {},
    create: {
      code: 'DITVI10',
      description: 'Welcome discount on handmade crochet products',
      discount_type: 'PERCENTAGE',
      discount_value: 10,
      minimum_order_amount: 499,
      is_active: true,
    },
  }).catch(() => undefined);

  await prisma.blogs.upsert({
    where: { slug: 'how-to-care-for-crochet-keychains-and-bookmarks' },
    update: {},
    create: {
      title: 'How to Care for Crochet Keychains and Bookmarks',
      slug: 'how-to-care-for-crochet-keychains-and-bookmarks',
      excerpt: 'Simple care tips to keep handmade crochet keychains and bookmarks clean and long-lasting.',
      content: 'Gently wipe crochet accessories with a soft damp cloth. Avoid soaking, harsh detergents and prolonged direct sunlight. Hand wash only when the yarn care instructions allow it, reshape while damp and dry naturally.',
      featured_image_url: 'https://images.unsplash.com/photo-1535632066927-ab7c9ab60908?auto=format&fit=crop&w=1000&q=80',
      author: 'Ditvi Crochet',
      status: 'ACTIVE',
    },
  });

  await prisma.blogs.upsert({
    where: { slug: 'crochet-gift-ideas-under-500' },
    update: {},
    create: {
      title: 'Handmade Crochet Gift Ideas under ₹500',
      slug: 'crochet-gift-ideas-under-500',
      excerpt: 'Useful crochet gifts for birthdays, book lovers and return gifts.',
      content: 'Crochet keychains, bookmarks, flower clips and small gift sets are practical handmade gifts under ₹500. Choose colours to match the recipient and confirm making time for personalised items.',
      featured_image_url: 'https://images.unsplash.com/photo-1515562141207-7a88fb7ce338?auto=format&fit=crop&w=1000&q=80',
      author: 'Ditvi Crochet',
      status: 'ACTIVE',
    },
  });

  console.log('Ditvi Crochet store seeded with handmade crochet products, categories, coupons and blogs.');
}
