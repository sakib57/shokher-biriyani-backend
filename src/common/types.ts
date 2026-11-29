// ─── roles.enum.ts ────────────────────────────────────────────────────────────
export enum Role {
  CUSTOMER = 'customer',
  ADMIN = 'admin',
  VENDOR = 'vendor',
}

// ─── api-response.ts ──────────────────────────────────────────────────────────
export interface ApiResponse<T = any> {
  success: boolean;
  message: string;
  data: T;
  meta?: PaginationMeta;
}

export interface PaginationMeta {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
}

export function paginate<T>(
  data: T[],
  total: number,
  page: number,
  limit: number,
  stats?: any,
): { data: T[]; meta: PaginationMeta; stats?: any } {
  const totalPages = Math.ceil(total / limit);
  return {
    data,
    meta: {
      total,
      page,
      limit,
      totalPages,
      hasNextPage: page < totalPages,
      hasPrevPage: page > 1,
    },
    stats,
  };
}

export type BannerPlacement =
  | 'hero'
  | 'promo_side'
  | 'category_top'
  | 'flash_sale'
  | 'popup';

export interface Banner {
  _id: string;
  title: string;
  subtitle?: string;
  image: string;
  link: string;
  cta?: string;
  bgColor?: string;
  placement: BannerPlacement;
  isActive: boolean;
  sortOrder: number;
  clickCount: number;
  startsAt?: string; // ISO date
  endsAt?: string | null;
}

export interface SiteSettings {
  logo: { url: string; alt: string };
  favicon: { url: string };
  banners: Banner[];

  contact: { phone: string; email: string; whatsapp: string };
  footer: {
    address: string;
    description: string;
    socialLinks: Record<string, string>;
    copyrightText: string;
  };
  seo: { title: string; description: string; keywords: string };
  store: {
    name: string;
    tagline: string;
    supportEmail: string;
    supportPhone: string;
    address: string;
  };
  order: {
    freeDeliveryThreshold: number;
    standardDeliveryFee: number;
    minOrderAmount: number;
  };
  features: {
    flashSale: boolean;
    reviews: boolean;
    rewardPoints: boolean;
    guestCheckout: boolean;
    maintenanceMode: boolean;
  };
}
