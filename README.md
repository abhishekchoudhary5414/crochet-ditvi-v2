# Ditvi Crochet: Handmade Crochet Website

**Website:** https://crochet.ditvi.org  
**Brand:** Ditvi Crochet  
**Business:** Handmade crochet keychains, bookmarks, gifts, bags and custom-made crochet products  
**Location:** Patna, Bihar, India

---

## 1. Brand overview

Ditvi Crochet is a handmade crochet studio based in Patna, Bihar. The website represents the Ditvi Crochet brand clearly across its content, metadata, product catalogue, social channels and customer support.

The core promise is simple:

- Handmade crochet products made by skilled artisans
- Soft, carefully selected yarn and high-quality finishing
- Ready-made and made-to-order pieces
- Personalised colours, sizes and gift options
- Delivery across India

All public-facing content should consistently describe crochet products and avoid unrelated brands or services.

---

## 2. Recommended positioning

Ditvi Crochet should be presented with one consistent identity:

- **Brand:** Ditvi Crochet
- **Website:** Ditvi Crochet | Handmade Crochet Bags, Flowers, Toys & Gifts in India
- **Primary audience:** Customers across India looking for handmade crochet gifts
- **Location:** Patna, Bihar
- **Support:** WhatsApp, email and the website contact form
- **Suggested entity description:** “Ditvi Crochet is a handmade crochet studio in Patna creating crochet keychains, bookmarks, bags, flowers, toys and custom gifts for customers across India.”

Use **Ditvi Crochet** rather than another brand name in page titles, metadata, logos, product titles, checkout emails, social channels and schema markup.

---

## 3. Main website features

- Responsive Next.js storefront
- Handmade crochet product catalogue
- Product categories and search
- Product detail pages with media, variants and stock
- Shopping cart and wishlist
- Guest and registered customer checkout
- Razorpay payment integration
- Coupon and shipping calculations
- Customer accounts and address management
- Order tracking and order confirmation
- Product reviews
- Instagram, Pinterest and YouTube content sections
- Contact and WhatsApp support
- Admin dashboard for catalogue, inventory, orders and content
- SEO metadata, sitemap and structured data

---

## 4. Product catalogue

Recommended catalogue language:

- Crochet keychains
- Crochet bookmarks
- Crochet flowers
- Crochet bags
- Crochet toys and amigurumi
- Crochet car hangings
- Crochet accessories
- Custom crochet gifts
- Handmade return gifts
- Crochet gift bundles

Each product should include accurate and customer-facing information:

- Product name
- Short description
- Detailed description
- SKU
- Selling price
- Compare-at price, only when genuine
- Stock quantity
- Pieces per product
- Yarn or fibre type
- Material
- Colours
- Size
- Weight
- Making time
- Care instructions
- Images and videos
- Category
- Availability
- FAQ content

### Pieces per product

The database stores the number of pieces included in a product as `piece_count`.

- Existing products: default to 1 piece
- New products: use 1 as the default
- Admin form: supports a minimum value of 1
- Product detail page: shows the piece count
- API create and edit operations: save the piece count

This field represents pieces included in the product, such as one keychain or a set of multiple items. It is separate from stock quantity.

---

## 5. Pages

### Storefront

- `/` — Homepage
- `/shop` — Complete shop catalogue
- `/product/[slug]` — Product detail page
- `/cart` — Shopping cart
- `/checkout` — Checkout
- `/wishlist` — Saved products
- `/account` — Customer account
- `/track-order` — Order tracking
- `/order-confirmed` — Order confirmation

### Information

- `/about` — Brand and maker story
- `/contact` — Contact information and form
- `/blog` — Crochet articles
- `/privacy-policy` — Privacy policy
- `/terms-and-conditions` — Terms and conditions
- `/shipping-policy` — Shipping information
- `/refund-policy` — Returns, replacement and refund information
- `/faq` — Frequently asked questions

### Growth pages

- `/custom-order` — Made-to-order crochet service
- `/bulk-orders` — Return gifts, wedding favours and wholesale enquiries
- `/gifts/under-100`
- `/gifts/for-book-lovers`
- `/gifts/return-gifts`

Keep category URLs clean and readable, for example:

- `/collections/crochet-keychains`
- `/collections/crochet-bookmarks`
- `/collections/crochet-bags`
- `/collections/crochet-toys`

---

## 6. Technology stack

- Next.js 16
- React 19
- TypeScript
- Prisma ORM
- PostgreSQL
- Tailwind-compatible global CSS and CSS modules
- Razorpay
- Google Drive media integration
- Nodemailer
- WhatsApp integration
- Pinterest, Instagram and YouTube integrations

---

## 7. Local setup

### Requirements

- Node.js 20 or newer
- npm
- PostgreSQL or a compatible hosted PostgreSQL database
- Razorpay account for checkout, if testing payments
- SMTP credentials for transactional email

### Installation

```bash
npm install
npx prisma generate
npm run dev
```

Open `http://localhost:3000`.

### Environment setup

Copy `.env.example` to `.env.local` and `.env`, then provide the required database, payment, mail and integration values.

Never commit secrets or real production credentials.

### Database commands

```bash
npx prisma db push
npx prisma generate
npx prisma studio
```

Use migrations for larger production schema changes where appropriate.

### Production build

```bash
npm run build
npm start
```

---

## 8. Project structure

```text
src/
  app/          Next.js pages, routes and API endpoints
  components/   Shared and page-specific React components
  lib/          Database, authentication, cart and integration helpers
  data/         Site configuration and static data
prisma/         Prisma schema
public/         Static assets and generated text files
scripts/        Database and maintenance scripts
```

Important areas include:

- `src/app/admin/dashboard` — Admin dashboard
- `src/components/admin/products` — Product add and edit interface
- `src/app/api/admin/products` — Product admin APIs
- `src/app/product/[slug]` — Product detail implementation
- `src/app/shop` — Shop listing
- `prisma/schema.prisma` — Database models

---

## 9. Database conventions

Use Prisma camel-case property names in application code and generated database column names in raw SQL when required.

Examples:

- `stockQuantity` maps to `stock_quantity`
- `pieceCount` maps to `piece_count`
- `primaryImageUrl` maps to `primary_image_url`
- `categoryId` maps to `category_id`

Stock quantity and piece count have different meanings:

- **Stock quantity:** Number of product units available for sale
- **Piece count:** Number of crocheted pieces included in one product unit

---

## 10. Content guidelines

Every public page should reinforce the Ditvi Crochet identity.

Use clear crochet-focused language:

- Handmade crochet
- Crocheted stitch by stitch
- Soft yarn
- Made to order
- Personalised colours
- Ready-made gift
- Handmade in Patna
- Shipped across India

Avoid publishing contradictory brand identities or unrelated product claims. Keep names, addresses, prices, delivery thresholds and support details consistent everywhere.

### Product copy

Write accurate, useful product descriptions that include:

- What the product is
- What it is made from
- Size and weight
- Available colours
- How it can be used or gifted
- Making and dispatch time
- Care instructions
- Replacement or damage policy

---

## 11. SEO and discovery checklist

- Use a unique title and meta description for every indexable page
- Keep the Ditvi Crochet brand consistent in titles
- Use descriptive H1 headings with relevant crochet keywords
- Add clean, self-referencing canonical URLs
- Keep sitemap URLs limited to final public pages
- Disallow admin, cart, account, wishlist and API routes from indexing where appropriate
- Submit `/sitemap.xml` to Google Search Console
- Add `Organization`, `WebSite`, `Product`, `Offer`, `BreadcrumbList`, `FAQPage` and `Article` schema where valid
- Add real aggregate ratings only when genuine reviews exist
- Use descriptive image filenames and alt text
- Use original or controlled media hosting instead of fragile hotlinks
- Ensure all FAQs and important content are present in server-rendered HTML
- Add policy pages and link them consistently from the footer
- Verify local business information across Google and social profiles

---

## 12. Security and operations

- Keep database credentials in environment variables
- Rotate exposed secrets immediately
- Validate all admin API requests
- Limit file upload types and sizes
- Back up the PostgreSQL database regularly
- Test payment verification in Razorpay sandbox before production
- Test refunds and stock restoration on safe test orders
- Monitor failed payments, email delivery and shipping-provider responses
- Keep dependencies and Prisma updated

---

## 13. Pre-release checklist

- [ ] All metadata and visible text describe Ditvi Crochet
- [ ] Product names, prices and stock match the database
- [ ] Existing products show 1 piece count by default
- [ ] New and edited products save the piece count correctly
- [ ] Product images and alt text are accurate
- [ ] Cart, checkout and payment work end to end
- [ ] Stock decrements after confirmed payment
- [ ] Refund and cancellation flows restore stock correctly
- [ ] Shipping and replacement policies are consistent
- [ ] Sitemap includes only public indexable pages
- [ ] Robots rules are correct
- [ ] Organisation and product schema validate successfully
- [ ] Search Console sitemap is submitted
- [ ] Production build and TypeScript checks pass

---

## 14. Maintenance notes

After updating products, categories, policies or metadata:

1. Verify the new content on desktop and mobile
2. Run `npm run build`
3. Check Prisma generation succeeds
4. Verify `/sitemap.xml` and `/robots.txt`
5. Test at least one product purchase
6. Test editing and saving a product in the admin dashboard
7. Confirm piece count and stock quantity display correctly
8. Monitor Search Console and Merchant Centre for errors