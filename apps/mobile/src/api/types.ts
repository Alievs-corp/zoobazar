import type { BackdropKey } from '../theme/backdrops';

export type Uuid = string;
export type Money = string;
export type IsoDateTime = string;

export interface ApiResponse<T> {
  readonly success: boolean;
  readonly message: string;
  readonly data: T;
}

export interface Page<T> {
  readonly content: readonly T[];
  readonly page: number;
  readonly size: number;
  readonly totalElements: number;
  readonly totalPages: number;
}

export type PetType = 'CAT' | 'DOG' | 'BIRD' | 'FISH' | 'SMALL' | 'ACCESSORY';

export interface Category {
  readonly id: Uuid;
  readonly slug: string;
  readonly name: string;
  readonly imageUrl: string | null;
  readonly petType: PetType | null;
  readonly sortOrder: number;
}

export interface BrandRef {
  readonly id: Uuid;
  readonly name: string;
  readonly slug: string;
}

export interface ProductSummary {
  readonly id: Uuid;
  readonly slug: string;
  readonly name: string;
  readonly imageUrl: string | null;
  readonly backdrop: BackdropKey;
  readonly petType: PetType;
  readonly categoryId: Uuid | null;
  readonly defaultVariantId: Uuid;
  readonly defaultVariantName: string;
  readonly price: Money;
  readonly compareAtPrice: Money | null;
  readonly rating: number | null;
  readonly brand?: BrandRef | null;
}

export interface ProductVariant {
  readonly id: Uuid;
  readonly sku: string;
  readonly name: string;
  readonly price: Money;
  readonly compareAtPrice: Money | null;
  readonly stock: number;
}

export interface ProductDetail extends ProductSummary {
  readonly description: string;
  readonly images: readonly string[];
  readonly variants: readonly ProductVariant[];
}

export type ProductSort = 'popular' | 'newest' | 'rating' | 'price_asc' | 'price_desc';

export interface ProductQuery {
  readonly q?: string;
  readonly category?: string;
  readonly petType?: PetType;
  readonly sort?: ProductSort;
  readonly brand?: string;
  readonly minPrice?: Money;
  readonly maxPrice?: Money;
  readonly inStock?: boolean;
  readonly size?: number;
}

export interface HeroSlide {
  readonly id: Uuid;
  readonly eyebrow: string;
  readonly headline: string;
  readonly accent: string;
  readonly imageUrl: string | null;
  readonly targetSlug: string | null;
}

export interface Shelf {
  readonly id: Uuid;
  readonly title: string;
  readonly products: readonly ProductSummary[];
}

export interface ShopForCard {
  readonly id: Uuid;
  readonly petType: PetType;
  readonly label: string;
  readonly imageUrl: string | null;
}

export interface Nutrient {
  readonly id: Uuid;
  readonly label: string;
}

export interface FooterLink {
  readonly id: Uuid;
  readonly label: string;
  readonly url: string;
}

export interface SocialLink {
  readonly id: Uuid;
  readonly kind: 'instagram' | 'facebook' | 'youtube';
  readonly url: string;
}

export interface HomeContent {
  readonly announcement: { readonly message: string; readonly visible: boolean };
  readonly heroSlides: readonly HeroSlide[];
  readonly shelves: readonly Shelf[];
  readonly marquee: {
    readonly dark: readonly string[];
    readonly blue: readonly string[];
  };
  readonly shopFor: readonly ShopForCard[];
  readonly mission: {
    readonly script: string;
    readonly headline: string;
    readonly accent: string;
    readonly sub: string;
    readonly imageUrl: string | null;
  };
  readonly explainer: {
    readonly titleA: string;
    readonly titleB: string;
    readonly bubbles: readonly { readonly id: Uuid; readonly title: string; readonly stamp: string }[];
    readonly equation: {
      readonly junk: string;
      readonly vitamins: string;
      readonly still: string;
      readonly result: string;
    };
    readonly script: string;
    readonly imageUrl: string | null;
  };
  readonly trust: {
    readonly headline: string;
    readonly body: string;
    readonly nutrients: readonly Nutrient[];
    readonly imageUrl: string | null;
  };
  readonly labReport: { readonly headline: string; readonly body: string; readonly ctaLabel: string; readonly url: string };
  readonly newsletter: { readonly body: string; readonly socials: readonly SocialLink[] };
  readonly footer: {
    readonly tagline: string;
    readonly links: readonly FooterLink[];
    readonly phone: string;
    readonly email: string;
    readonly copyright: string;
  };
}

export type OrderStatus =
  | 'PENDING_PAYMENT'
  | 'PAID'
  | 'PROCESSING'
  | 'SHIPPED'
  | 'DELIVERED'
  | 'COMPLETED'
  | 'CANCELLED';

export type PaymentMethod = 'CARD' | 'CASH_ON_DELIVERY';

export type OrderPaymentStatus = 'UNPAID' | 'PAID' | 'FAILED' | 'EXPIRED' | 'REFUNDED';

export interface Address {
  readonly id: Uuid;
  readonly label: string | null;
  readonly city: string;
  readonly district: string | null;
  readonly street: string;
  readonly building: string | null;
  readonly apartment: string | null;
  readonly defaultAddress: boolean;
}

export interface CheckoutQuote {
  readonly subtotal: Money;
  readonly discount: Money;
  readonly deliveryFee: Money;
  readonly total: Money;
  readonly couponCode: string | null;
  readonly couponError: string | null;
  readonly itemCount: number;
  readonly issues: readonly string[];
}

export interface CheckoutResult {
  readonly orderId: Uuid;
  readonly orderNumber: string;
  readonly paymentStatus: OrderPaymentStatus;
  readonly method: PaymentMethod;
  readonly paymentUrl: string | null;
  readonly total: Money;
}

export interface OrderItem {
  readonly id: Uuid;
  readonly productId: Uuid | null;
  readonly variantId: Uuid | null;
  readonly slug: string | null;
  readonly name: string;
  readonly variantName: string | null;
  readonly unitPrice: Money;
  readonly quantity: number;
  readonly backdrop: BackdropKey;
  readonly imageUrl: string | null;
}

export interface OrderSummary {
  readonly id: Uuid;
  readonly number: string;
  readonly status: OrderStatus;
  readonly total: Money;
  readonly itemCount: number;
  readonly createdAt: IsoDateTime;
}

export interface OrderDetail extends OrderSummary {
  readonly paymentMethod: PaymentMethod;
  readonly subtotal: Money;
  readonly discount: Money;
  readonly deliveryFee: Money;
  readonly items: readonly OrderItem[];
}

export type ReorderAvailability = 'AVAILABLE' | 'OUT_OF_STOCK' | 'UNAVAILABLE';

export interface ReorderLine {
  readonly variantId: Uuid | null;
  readonly productId: Uuid | null;
  readonly slug: string | null;
  readonly name: string;
  readonly variantName: string | null;
  readonly imageUrl: string | null;
  readonly backdrop: BackdropKey;
  readonly quantity: number;
  readonly previousPrice: Money;
  readonly price: Money | null;
  readonly stock: number;
  readonly availability: ReorderAvailability;
}

export interface ReorderProduct {
  readonly item: ReorderLine;
  readonly lastOrderedAt: IsoDateTime;
}

export interface TokenPair {
  readonly accessToken: string;
  readonly refreshToken: string;
}

export interface ServerCartItem {
  readonly id: Uuid;
  readonly variantId: Uuid;
  readonly productId: Uuid;
  readonly productName: string;
  readonly productSlug: string;
  readonly variantName: string;
  readonly sku: string;
  readonly imageUrl: string | null;
  readonly unitPrice: Money;
  readonly quantity: number;
  readonly lineTotal: Money;
  readonly stock: number;
  readonly available: boolean;
}

export interface ServerCart {
  readonly id: Uuid;
  readonly items: readonly ServerCartItem[];
  readonly itemCount: number;
  readonly couponCode: string | null;
  readonly couponError: string | null;
  readonly subtotal: Money;
  readonly discount: Money;
  readonly total: Money;
  readonly currency: string;
}
