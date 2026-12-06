# Ditvi Crochet: Site Audit + SEO / GEO / AEO Plan

**Site audited:** https://crochet.ditvi.org
**Pages reviewed:** homepage, `/blog`, one product page (Ember Bloom Rose Keychain), `/sitemap.xml`
**Not reviewed:** `/about`, `/shop`, `/contact`, `/custom-order`, `robots.txt`, and the page source JSON-LD (the fetch tool shows rendered text and meta tags, not structured data). Check these in Search Console and the Rich Results Test.

---

## 0. Executive summary

The live site is a **handmade crochet shop** (keychains, bookmarks, custom orders) based in **Patna, Bihar**. But large parts of its code still say it is an **astrology crystal-bracelet store** called "Aura Bracelets India". Google, AI engines and customers get contradictory signals about what Ditvi Crochet is.

**Fix this first.** Everything else in this plan depends on it.


| P0 | WhatsApp prefilled message asks for "the right energized astrology crystal bracelet" | Floating button + contact |
| P1 | Sitemap has only 8 URLs and lists the wrong collection URL | `/sitemap.xml` |
| P1 | Reviews are for products that don't exist in the catalog | Homepage testimonials |
| P1 | Developer placeholder text visible on the live homepage | YouTube / Instagram sections |
| P1 | Mailto address contains a space | Contact + product page |

---

## 1. Findings by area

### 1.1 Entity and brand consistency (P0)

The site uses at least three brand identities:

| Signal | Value found |
|---|---|
| Header, logo, copyright | Ditvi Crochet |
| `og:site_name`, `application-name`, product `<title>` suffix | **Aura Bracelets India** |
| Footer logo caption | "Ditvi Crochet / Crochet Items" |
| Footer description | Vedic astrology + energized crystal bracelets |
| Homepage meta description | "Consecrated natural crystal bracelets tuned to your Kundli & Mulank" |
| Homepage `<title>` | "Ditvi Crochet \| Vedic Astrology & Crystal Energy Bracelets" |
| Blog meta description | "ancient Vedic wisdom... curated by Astro Acharyas" |
| Blog OG tags | Crochet (correct) |
| Blog `<title>` | Astrology (wrong) |

**Why it matters:** the blog page has crochet OG tags but an astrology title and description. That kind of mismatch is exactly what makes search engines rewrite titles and makes LLMs describe the brand wrongly.

**Fix**
- Pick one brand name: **Ditvi Crochet**. Remove "Aura Bracelets India" everywhere.
- Rewrite every global string (default metadata, footer, WhatsApp text, blog hero) to describe crochet only.
- If the astrology/bracelet business is a *separate* real business, keep it on its own domain or subdomain and do not mix the two in one site's metadata.

**Recommended homepage metadata**

```
Title (≤60 chars):
Handmade Crochet Keychains & Bookmarks | Ditvi Crochet, Patna

Meta description (≤155 chars):
Buy handmade crochet keychains, flower bookmarks and custom gifts from Ditvi Crochet, Patna. Soft yarn, made to order, delivery across India from ₹49.
```

### 1.2 Catalog vs. promise mismatch

- Homepage hero: "Amigurumi, bags, home decor and wearables."
- Actual catalog (from the sitemap and categories): **2 categories** (keychains, bookmarks) and **5 products**.
- Footer links to `?category=amigurumi`, `?category=bags`, `?category=decor`. These categories appear to have no products on the homepage, so they are likely empty pages.

**Fix**
- Either add those products, or rewrite the hero and footer to say what you actually sell today ("crochet keychains, bookmarks and custom gifts").
- Remove links to empty categories. Empty category pages are thin content and harm trust.
- AI engines read your homepage copy and will tell users you sell amigurumi and bags. When they find nothing, that is a bad experience for them and for you.

### 1.3 Sitemap and crawl structure

**Current sitemap (8 URLs):** homepage, `/collections/all`, `/track-order`, and 5 product pages.

Problems:
1. `/collections/all` is in the sitemap, but the nav and footer use **`/shop`**. Confirm which one exists. If `/collections/all` redirects, list the final URL only.
2. `/track-order` is a utility page and shouldn't be in the sitemap.
3. Missing: `/shop`, category pages, `/about`, `/contact`, `/custom-order`, `/blog` (when it has real articles), `/privacy-policy`, `/terms-and-conditions`.
4. Every static page has an identical `lastmod` (the generation time). Google learns to ignore unreliable `lastmod`, so set it to the real last content change.
5. `changefreq` and `priority` are ignored by Google; harmless but unnecessary.
6. Categories are query-string URLs (`/shop?category=handmade-crochet-keychains-768&page=1`) with a numeric ID in the slug. Those are hard to rank and may be treated as duplicates.

**Fix**
- Give categories real paths: `/collections/crochet-keychains`, `/collections/crochet-bookmarks`. Redirect the old query URLs with 301.
- Drop the numeric suffix from category slugs. Keep product IDs only if the system needs them.
- Canonical on `/shop?category=...&page=2` should self-reference or point to the clean path.
- Add `Sitemap: https://crochet.ditvi.org/sitemap.xml` to `robots.txt` and block `/cart`, `/account`, `/wishlist`, `/track-order`, `/api`, `/admin`.

### 1.4 Titles, H1s and on-page copy

| Page | Current | Problem |
|---|---|---|
| Home H1 | "Handmade crochet that feels as warm as it looks" | No product keywords, no place |
| Product `<title>` | "Ember Bloom – Handmade Crochet Rose Keychain \| Handmade… \| Aura Bracelets India" | Truncated category name ("Handmade…"), wrong brand |

**Recommendations**
- Home H1: **"Handmade Crochet Keychains, Bookmarks & Custom Gifts"** with the current line as a subheading.
- Product title: `Ember Bloom Crochet Rose Keychain, Handmade | Ditvi Crochet` (under 60 characters).
- Product meta description: lead with size, material and price ("6 cm handmade crochet rose keychain with gold-tone ring. ₹49. Made to order in Patna, shipped across India.").
- Add 150-250 words of unique intro copy on each category page (use cases, yarn, care, gifting).
- Product names are already keyword-rich ("Handmade Crochet Sunflower Bookmark"). Keep that pattern.

### 1.5 Product pages (strong base, several fixes)

**What's good:** SKU, size, origin, care instructions, "how to use", "best for", a 9-question FAQ, multiple images, GST-inclusive pricing and breadcrumbs. This is more than most small crochet shops have and is excellent raw material for AEO and GEO.

**What to fix**
- **Material field is a colour.** "Material: Yellow crochet yarn". Use the real fibre ("100% acrylic yarn" or "cotton yarn") and put colours in a separate field. The Sunflower Bookmark says "cotton or acrylic, depending on actual yarn used", which reads as an unfinished template. Pick one.
- **"Colours Used"** label has no value. Fill it or hide it.
- **Weight:** "Light & Soft" isn't a weight. Give grams (e.g. "approx. 12 g").
- **Size:** "6 Cm" becomes "6 cm" (height or diameter? say which).
- **FAQ answers:** in the fetched page only the first answer was visible. Make sure all answers are in the HTML (accordion content in the DOM) and are duplicated in `FAQPage` JSON-LD.
- **"Trusted by 300+ Happy Customers"** next to "0.0 (0 reviews)". The contradiction hurts credibility. Either show real numbers or remove the badge.
- **Uniform "Save 67%"** (₹49 vs ₹149; ₹59 vs ₹179) on every product. Google Merchant Center checks that a compare-at price was genuinely charged recently. A permanent fake MRP can cause price-related disapprovals. Use a real price, or make the MRP a true list price.
- **Images** are hotlinked from Google Drive (`lh3.googleusercontent.com/d/...`). Drive links can be rate-limited, expire when sharing settings change, and give you no control of caching, formats or filenames. Move product images to your own storage or an image CDN (Cloudinary, Cloudflare R2, Vercel Blob) with descriptive filenames such as `ember-bloom-crochet-rose-keychain-yellow.webp`.
- **Alt text:** product-page images have "view 1/2/3/4" alt text. Make them descriptive ("Yellow and orange crochet rose keychain on a brass keyring, held in hand"). Homepage best-seller image links have empty alt text.
- The `Related products` block is good internal linking. Add a "Frequently bought with" bundle (see 3.6).

### 1.6 Reviews and trust signals (P1)

- Homepage: "**5.0** from 6 verified orders", but the reviewed items are *Crochet Flower Hair Clip, Custom Crochet Gift Set, Crochet Car Hanging, Crochet Evil Eye Keychain, Handmade Crochet Bracelet, Crochet Bag Charm*. **None of these exist in the sitemap or the shop.**
- Product pages show **0 reviews** for every product.
- The testimonial carousel is rendered twice in the markup (duplicate content).

**Risks**
- If these are marked up as `Review` / `AggregateRating` schema, Google can treat that as misleading. It is also against its review snippet guidelines for reviews that don't relate to the page's product.
- Customers who click "Crochet Car Hanging" and can't find it lose trust.

**Fix**
- Replace with real reviews of real products. Use WhatsApp screenshots with customer permission as an interim.
- Don't add review schema until reviews are real, on-page and product-specific.
- Show review counts per product only when above zero.
- Remove the duplicated carousel nodes (or ensure the duplicate is `aria-hidden`).

### 1.7 Visible placeholder and developer text (P1)

On the live homepage:
- "No published YouTube videos yet. Add videos from the admin dashboard."
- "Add your Instagram post links in `instagramPosts.ts` to show them here."
- Blog: "Showing 0 articles"
- Nav icon links render as raw paths (`/account`, `/wishlist`, `/cart`), so add proper `aria-label`s.
- A loading splash ("Crocheting your page… Winding fresh yarn…") is in the HTML. Confirm it doesn't delay LCP or get indexed as page content.

**Fix:** hide any section with no content (`display` only when data exists). Empty sections tell Google and users the site is unfinished.

### 1.8 Policies and trust pages

- Footer has only **Privacy** and **Terms**. There is no Shipping policy, Refund/Returns policy or FAQ page.
- The "No Refund Policy" exists, but only inside the product page.
- Prices say "Incl. GST", but no GSTIN appears in the footer (the original README planned it).
- Delivery claims differ: product page says "Free Delivery above ₹249"; the WhatsApp channel mock-up says "free delivery across India on eligible orders".

**Fix**
- Create `/shipping-policy`, `/refund-policy`, `/faq`, and link them from the footer.
- Declare the same return policy in **Google Merchant Center** (a "no returns" policy is allowed but must be declared accurately; consider offering replacement for damaged or wrong items, which you already describe).
- Keep the free-delivery threshold identical everywhere.
- Add GSTIN (if registered) and a legal business name.

### 1.9 Contact and local details

- **Email is broken:** `crochet items.ditvi@gmail.com` contains a space, and the `mailto:` link is invalid. Correct the address and consider a domain email (e.g. `hello@ditvi.org`) for trust.
- **Hours "24 Hours (Daily)"** for a handmade studio is not believable and can be flagged in a Google Business Profile. Use real support hours or "WhatsApp replies within 24 hours".
- NAP (Name, Address, Phone) is consistent across the site: Ditvi Crochet, Chanakya Nagar Road, Agam Kua, Patna, Bihar 800007, +91 95179 73153. Keep it identical on Google Business Profile, Instagram, Pinterest and any directories.
- If customers don't visit the studio, set up the Google Business Profile as a **service-area business** (Patna + shipping India), not a storefront.

---

## 2. Technical SEO checklist

| Item | Action |
|---|---|
| Canonicals | `/blog` canonical points to the homepage. Every page needs a self-referencing canonical |
| Titles/meta | Unique per page; remove all astrology text and "Aura Bracelets India" |
| `robots.txt` | Allow all public pages; disallow cart/account/wishlist/track-order/api/admin; list the sitemap; allow AI crawlers (see 4.4) |
| Sitemap | Rebuild per 1.3, with real `lastmod` and only indexable canonical URLs |
| Structured data | `Organization`, `WebSite`, `Product` (+ `Offer`, `brand`, `sku`, `material`, `size`), `BreadcrumbList`, `FAQPage`, `ItemList` on categories. Validate with the Rich Results Test |
| Shipping/returns schema | `shippingDetails` and `hasMerchantReturnPolicy` on offers (must match the policy pages) |
| Images | Own CDN, WebP/AVIF, descriptive filenames and alt text, explicit width/height, `priority` only on the LCP image |
| Core Web Vitals | Test the homepage in PageSpeed Insights (mobile). The hero + many large Next/Image requests at `w=3840` are heavy; set sensible `sizes` |
| Search Console | The site already has a verification tag. Submit the new sitemap; check Pages, Enhancements and Merchant listings reports |
| Merchant Center | Submit a product feed (free listings). Titles like "Handmade Crochet Rose Keychain, Yellow & Orange, 6 cm" |
| Subdomain | The site lives on `crochet.ditvi.org`. If `ditvi.org` is a related brand, link the two in both directions and use `Organization` + `sameAs`/`parentOrganization`. If you can, consider a separate dedicated domain for long-term brand building |

---

## 3. SEO strategy (what to rank for)

### 3.1 Keyword map

| Page | Primary keyword | Supporting |
|---|---|---|
| Home | handmade crochet gifts India | crochet keychains online, buy crochet online India |
| Keychains category | crochet keychain | flower keychain handmade, bag charm crochet, return gift keychains |
| Bookmarks category | crochet bookmark | flower bookmark handmade, gift for book lovers |
| Sunflower bookmark | crochet sunflower bookmark | handmade bookmark India |
| Rose keychain | crochet rose keychain | handmade flower keychain |
| Custom order | custom crochet gifts India | personalised crochet, crochet with name |
| Local | handmade gifts in Patna | crochet shop Patna, crochet Bihar |

### 3.2 Search intent that suits this catalog

- **Gifting:** "return gifts for kids birthday under 100", "gift for book lover", "friendship day gift handmade", "Raksha Bandhan gift handmade"
- **Bulk/wholesale:** "crochet keychains bulk India", "return gift keychains bulk". Your contact form already has a Wholesale & Bulk option, so build a landing page for it.
- **Custom:** "custom colour crochet keychain", "crochet keychain with name"
- **Seasonal:** Valentine's Day (heart keychains), Raksha Bandhan, Diwali, Christmas, Teachers' Day, Friendship Day, wedding favours

### 3.3 Pages to build

1. `/collections/crochet-keychains` and `/collections/crochet-bookmarks` (clean URLs, intro copy, FAQ)
2. `/custom-order` as a proper landing page (process, colour options, lead times, examples, FAQ)
3. `/bulk-orders` for return gifts and wedding favours
4. `/about` with the maker's name, photo, story and studio location in Patna (verify what is on the existing page)
5. `/shipping-policy`, `/refund-policy`, `/faq`
6. Gift guides: `/gifts/under-100`, `/gifts/for-book-lovers`, `/gifts/return-gifts`

### 3.4 Blog (replace the astrology placeholder)

Publish real crochet content. Starter list:

1. How to care for crochet keychains and bookmarks
2. Acrylic vs cotton yarn: which is better for keychains?
3. 15 handmade return gift ideas under ₹100
4. How to choose a gift for a book lover
5. How long does a custom crochet order take?
6. How to crochet a daisy / rose / sunflower (video + written steps; ties to YouTube)
7. Crochet bookmark vs paper bookmark: do they protect pages?
8. Festive gift guides (Raksha Bandhan, Diwali, Valentine's)

Each post should link to the matching products and carry an author byline (the maker).

### 3.5 Hindi / Hinglish

Searches in India often mix languages: "crochet keychain kaise banate hain", "handmade gift return gift ke liye", "crochet ka saman online". Add Hindi versions of the top 5 pages and use `hreflang` (`en-IN`, `hi-IN`).

### 3.6 Conversion-linked SEO (important at ₹49-₹59 prices)

At ₹49 with free delivery only above ₹249, one keychain doesn't reach free delivery. Bundles help both conversion and keyword coverage:
- "Pack of 5 crochet keychains" (return-gift pack)
- "Book lover set: bookmark + keychain"
- "Custom gift hamper"

Each bundle is its own indexable product page targeting a gifting keyword.

---

## 4. GEO (Generative Engine Optimization)

Goal: have ChatGPT, Perplexity, Gemini, Google AI Overviews and Claude cite or recommend Ditvi Crochet for handmade crochet gifts in India.

### 4.1 Make the entity clear and consistent
- One name, one description, everywhere. Suggested entity statement:
  > Ditvi Crochet is a handmade crochet studio in Patna, Bihar, making crochet keychains, flower bookmarks and custom gifts, shipped across India.
- Put that sentence in the About page, footer, `Organization` schema, Instagram bio, YouTube channel description and Pinterest profile.
- `Organization` schema with `sameAs` for Instagram, Pinterest, YouTube and the WhatsApp channel (all already exist at `@ditvicrochet`).

### 4.2 Remove contradictory signals
Until the astrology text is gone, AI systems may describe you as an astrology jewellery brand. This is the single biggest GEO fix (see section 1.1).

### 4.3 Publish citable, factual content
LLMs quote specific facts. Product pages already have them; expand with:
- Exact dimensions and weights
- Yarn type, fibre content, care instructions
- Typical lead times for ready and custom orders
- Shipping times and costs by region
- Price ranges ("Ditvi Crochet keychains start at ₹49")
- A "How our crochet is made" page with process steps and photos

### 4.4 Allow AI crawlers
In `robots.txt`, allow `GPTBot`, `OAI-SearchBot`, `PerplexityBot`, `ClaudeBot` and `Google-Extended` unless you have a reason to block them. Make sure product and policy content is in the server-rendered HTML (the site is Next.js, so this should be the case; verify with "view source").

### 4.5 `llms.txt`
Add `/llms.txt`. It's optional and not a confirmed ranking factor, but it is cheap. Sample:

```
# Ditvi Crochet
> Handmade crochet keychains, flower bookmarks and custom crochet gifts from Patna, Bihar. Made to order, shipped across India. Prices from ₹49.

## Shop
- [All crochet](https://crochet.ditvi.org/shop)
- [Crochet keychains](https://crochet.ditvi.org/collections/crochet-keychains)
- [Crochet bookmarks](https://crochet.ditvi.org/collections/crochet-bookmarks)
- [Custom orders](https://crochet.ditvi.org/custom-order)

## Policies
- [Shipping](https://crochet.ditvi.org/shipping-policy)
- [Refunds](https://crochet.ditvi.org/refund-policy)
- [FAQ](https://crochet.ditvi.org/faq)

## Contact
- WhatsApp: +91 95179 73153
- Studio: Chanakya Nagar Road, Agam Kua, Patna, Bihar 800007
```

### 4.6 Third-party mentions (what AI engines trust)
- **Pinterest** is the most important off-site channel for crochet. You already have boards; turn on Rich Pins (product) and pin every product with a descriptive title and a link.
- **YouTube** tutorials (the section is empty today). Title them as questions or how-tos, add transcripts and chapters, and link to the matching product.
- **Instagram Reels** showing the making process, with product links in the bio.
- Get listed or reviewed in "best handmade gifts India" roundups; join craft marketplaces and Indian handmade-gift directories.
- Answer crochet questions on Quora and Reddit (r/crochet, r/IndianCraft-type communities) helpfully, without spamming.

### 4.7 Freshness
Show "Last updated" on guides, and refresh seasonal gift pages every year ahead of the festival.

---

## 5. AEO (Answer Engine Optimization)

Goal: win featured snippets, People Also Ask boxes and voice answers.

### 5.1 You already have a head start
The Ember Bloom page has 9 FAQs, care steps and "how to use" lists. Make them machine-readable:
- Put answers visibly in the HTML (not collapsed behind JavaScript only)
- Mirror them exactly in `FAQPage` JSON-LD
- Open each answer with a direct, 1-2 sentence reply, then add detail

**Example (from the existing FAQ topics):**

> **How should I clean my crochet flower keychain?**
> Gently wipe it with a soft, slightly damp cloth. Don't machine wash or soak it, and keep it away from harsh detergents and direct sunlight.

### 5.2 Question clusters to target

| Cluster | Questions |
|---|---|
| Care | How to wash a crochet keychain? Can crochet bookmarks get wet? How to keep crochet from fading? |
| Materials | Is acrylic or cotton yarn better for keychains? Is crochet yarn skin-friendly? |
| Gifting | What can I gift a book lover under ₹100? What are good return gifts for kids? |
| Custom | Can I order a crochet keychain in custom colours? How long does a custom crochet order take? |
| Buying | Is handmade crochet worth the price? Do crochet keychains last? |
| Local | Where can I buy handmade crochet in Patna? |

### 5.3 Format for snippets
- Short answer first (40-60 words), then detail
- Numbered steps for how-tos (use `HowTo` schema for the care and tutorial posts)
- Comparison tables (acrylic vs cotton; bookmark types)
- One question per H2/H3 so each is an extractable passage

### 5.4 Claims to keep accurate
- Don't claim "100% cotton" unless true (current copy hedges between cotton and acrylic).
- "Skin-friendly for babies" is a safety claim. Only keep it if you can support it (yarn spec), and avoid baby-safe wording on keychains with small parts.
- Don't publish "Trusted by 300+ customers" or "5.0 from 6 verified orders" unless the numbers are real and visible.

---

## 6. Structured data to implement

| Page | Schema |
|---|---|
| All | `Organization` (name, url, logo, address, telephone, `sameAs`), `WebSite` |
| Home | `WebSite` + `SearchAction` (only if on-site search exists) |
| Category | `CollectionPage` + `ItemList`, `BreadcrumbList`, `FAQPage` |
| Product | `Product` (name, image[], description, sku, brand, material, size, `offers` with price, currency INR, availability, `shippingDetails`, `hasMerchantReturnPolicy`), `BreadcrumbList`, `FAQPage`. Add `aggregateRating`/`review` only when real reviews exist |
| Blog post | `Article` / `BlogPosting` with author and dates, `BreadcrumbList` |
| Local | `LocalBusiness` or `Store` (service-area) with real hours |

---

## 7. 90-day roadmap

### Weeks 1-2: Fix the foundation (P0/P1)
- [ ] Replace all astrology and "Aura Bracelets India" text (metadata, footer, blog hero, WhatsApp prefill)
- [ ] Rewrite homepage title, description and H1
- [ ] Fix `/blog` (remove astrology copy, fix canonical, hide until it has real articles)
- [ ] Hide empty YouTube/Instagram placeholders
- [ ] Fix the email address (remove the space) and set honest support hours
- [ ] Remove or replace the fake-looking reviews and the "300+ customers" badge
- [ ] Rebuild the sitemap and `robots.txt`; submit in Search Console

### Weeks 3-4: Catalog and pages
- [ ] Clean category URLs (`/collections/...`) with 301 redirects
- [ ] Remove links to empty categories (or add the products)
- [ ] Add Shipping, Refund and FAQ pages; add GSTIN if applicable
- [ ] Fix product fields (real material, weight, colours); host images on your own CDN
- [ ] Implement `Organization`, `Product`, `BreadcrumbList`, `FAQPage` schema; validate

### Weeks 5-8: Content
- [ ] Publish 6-8 blog posts from the list in 3.4
- [ ] Build `/custom-order`, `/bulk-orders` and 2-3 gift guides
- [ ] Add bundles (pack of 5, book-lover set)
- [ ] Set up Google Merchant Center feed and Google Business Profile (service-area)
- [ ] Add `llms.txt`; allow AI crawlers

### Weeks 9-12: Distribution and measurement
- [ ] Upload 8-10 YouTube tutorials; add Pinterest Rich Pins and pin all products
- [ ] Hindi versions of the top 5 pages
- [ ] Collect genuine reviews (post-delivery WhatsApp request with review link); then enable review schema
- [ ] Outreach to gift-guide and handmade-India roundups
- [ ] Review Search Console, Merchant Center and GA4; test 20 target prompts in ChatGPT, Perplexity and Gemini

---

## 8. KPIs

| Metric | Source | Starting point |
|---|---|---|
| Indexed pages vs sitemap pages | Search Console | 8 sitemap URLs today |
| Impressions / clicks for "crochet keychain", "crochet bookmark", "handmade gifts" queries | Search Console | Baseline in week 1 |
| Merchant Center free-listing clicks | Merchant Center | New |
| Product page reviews (real) | On-site | 0 |
| WhatsApp click-to-chat events | GA4 | Set up tracking |
| Branded search ("Ditvi Crochet") | Search Console | Baseline in week 1 |
| AI citation check (20 fixed prompts, monthly) | Manual | Baseline in week 1 |
| Core Web Vitals (mobile LCP < 2.5s) | PageSpeed / CrUX | Measure in week 1 |

---

## 9. Quick wins (can be done in one day)

1. Delete "Aura Bracelets India" from the site name and metadata.
2. Replace the homepage title and description (section 1.1).
3. Replace the footer paragraph with a crochet description.
4. Change the WhatsApp prefilled text to something like "Hi Ditvi Crochet! I'd like help choosing a crochet piece."
5. Fix the email address.
6. Hide the empty YouTube/Instagram sections and the blog until real content exists.
7. Remove footer links to categories that have no products.
8. Add `/shop` (not `/collections/all`) to the sitemap, or redirect properly.

---

*Based on a review of crochet.ditvi.org on 6 December 2026. Re-check items after changes, since the site is clearly still being updated. Page source, structured data and `robots.txt` were not inspected and should be verified directly.*