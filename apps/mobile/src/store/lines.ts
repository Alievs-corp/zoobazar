import type { ProductDetail, ProductSummary, ProductVariant } from '../api/types';
import type { NewCartLine } from './cart-math';

export function lineFromSummary(product: ProductSummary): NewCartLine {
  return {
    variantId: product.defaultVariantId,
    productId: product.id,
    slug: product.slug,
    name: product.name,
    variantName: product.defaultVariantName,
    unitPrice: product.price,
    backdrop: product.backdrop,
    imageUrl: product.imageUrl,
  };
}

export function lineFromVariant(product: ProductDetail, variant: ProductVariant): NewCartLine {
  return {
    variantId: variant.id,
    productId: product.id,
    slug: product.slug,
    name: product.name,
    variantName: variant.name,
    unitPrice: variant.price,
    backdrop: product.backdrop,
    imageUrl: product.imageUrl,
  };
}
