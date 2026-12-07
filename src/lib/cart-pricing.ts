export interface PriceableProduct {
  id: string;
  name: string;
  slug: string;
  price: number;
  giftWrapPrice?: number | null;
  structuredContent?: unknown;
  primaryImage: string;
  inStock: boolean;
  stockQuantity: number;
}

export function computeUnitPrice(
  product: Pick<PriceableProduct, 'price' | 'giftWrapPrice'>,
  giftWrap?: boolean
): number {
  const basePrice = Number(product.price || 0);
  const giftWrapAddon = giftWrap ? Number(product.giftWrapPrice || 0) : 0;
  return basePrice + giftWrapAddon;
}
