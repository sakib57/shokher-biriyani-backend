import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

export type SettingsDocument = Settings & Document;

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
  startsAt?: string;
  endsAt?: string | null;
}

export interface SiteSettings {
  // Branding
  logo: { url: string; alt: string };
  favicon: { url: string };

  // Banners (single array with placement field)
  banners: Banner[];

  // Contact
  contact: { phone: string; email: string; whatsapp: string };

  // Footer
  footer: {
    address: string;
    description: string;
    socialLinks: { facebook?: string; instagram?: string; youtube?: string };
    copyrightText: string;
  };

  // SEO
  seo: { title: string; description: string; keywords: string };

  // Store
  store: {
    name: string;
    tagline: string;
    supportEmail: string;
    supportPhone: string;
    address: string;
  };

  // Order
  order: {
    freeDeliveryThreshold: number;
    standardDeliveryFee: number;
    minOrderAmount: number;
  };

  // Features
  features: {
    flashSale: boolean;
    reviews: boolean;
    rewardPoints: boolean;
    guestCheckout: boolean;
    maintenanceMode: boolean;
  };
}

@Schema({ timestamps: true })
export class Settings {
  @Prop({ required: true, unique: true, default: 'site' })
  key: string;

  @Prop({ type: Object, required: true })
  value: SiteSettings;
}

export const SettingsSchema = SchemaFactory.createForClass(Settings);
