import type { OrderDetail, OrderItem, OrderStatus, PaymentMethod, ReorderProduct } from '../api/types';
import { multiplyMoney, sumMoney } from '../lib/money';
import { MOCK_PRODUCTS } from './products';

function orderId(index: number): string {
  return `e0000000-0000-4000-8000-${String(index).padStart(12, '0')}`;
}

function itemsFor(orderIndex: number, productIndexes: readonly number[]): readonly OrderItem[] {
  const items: OrderItem[] = [];
  productIndexes.forEach((productIndex, position) => {
    const product = MOCK_PRODUCTS[productIndex];
    const variant = product?.variants[0];
    if (product === undefined || variant === undefined) return;
    items.push({
      id: `f0000000-0000-4000-8000-${String(orderIndex * 10 + position).padStart(12, '0')}`,
      productId: product.id,
      variantId: variant.id,
      slug: product.slug,
      name: product.name,
      variantName: variant.name,
      unitPrice: variant.price,
      quantity: position + 1,
      backdrop: product.backdrop,
      imageUrl: product.imageUrl,
    });
  });
  return items;
}

function buildOrder(
  index: number,
  status: OrderStatus,
  createdAt: string,
  productIndexes: readonly number[],
  paymentMethod: PaymentMethod = 'CARD',
): OrderDetail {
  const items = itemsFor(index, productIndexes);
  const subtotal = sumMoney(items.map((item) => multiplyMoney(item.unitPrice, item.quantity)));
  return {
    id: orderId(index),
    number: `ZB-${1000 + index}`,
    status,
    paymentMethod,
    total: subtotal,
    subtotal,
    discount: '0.00',
    deliveryFee: '0.00',
    itemCount: items.reduce((count, item) => count + item.quantity, 0),
    createdAt,
    items,
  };
}

export const MOCK_ORDERS: readonly OrderDetail[] = [
  buildOrder(5, 'PENDING_PAYMENT', '2026-12-18T08:15:00Z', [1]),
  buildOrder(4, 'PROCESSING', '2026-12-17T16:40:00Z', [6, 7], 'CASH_ON_DELIVERY'),
  buildOrder(3, 'SHIPPED', '2026-12-16T10:30:00Z', [0, 3]),
  buildOrder(2, 'DELIVERED', '2026-12-04T14:10:00Z', [2, 4, 1]),
  buildOrder(1, 'COMPLETED', '2026-11-20T09:05:00Z', [5]),
];

export function findMockOrder(id: string): OrderDetail {
  return MOCK_ORDERS.find((order) => order.id === id) ?? (MOCK_ORDERS[0] as OrderDetail);
}

export const MOCK_REORDER: readonly ReorderProduct[] = MOCK_PRODUCTS.slice(0, 5).map((product, index) => ({
  product: {
    id: product.id,
    slug: product.slug,
    name: product.name,
    imageUrl: product.imageUrl,
    backdrop: product.backdrop,
    petType: product.petType,
    categoryId: product.categoryId,
    defaultVariantId: product.defaultVariantId,
    defaultVariantName: product.defaultVariantName,
    price: product.price,
    compareAtPrice: product.compareAtPrice,
    rating: product.rating,
  },
  lastOrderedAt: `2026-11-${String(20 - index).padStart(2, '0')}T09:00:00Z`,
}));

export const MOCK_TRENDING: readonly string[] = ['salmon', 'beef', 'treats', 'tuna', 'hay'];
