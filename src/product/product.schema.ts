import { Prop, Schema as DBSchema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types, Schema } from 'mongoose';

// ─── Subdocuments ──────────────────────────────────────────────────────────────
export class ProductImages {
  @Prop({ required: true })
  url: string;

  @Prop()
  publicId: string;
}

export class Ingredient {
  @Prop({ required: true, trim: true })
  name: string;

  @Prop({ required: true, trim: true })
  bnName: string;
}

export class ProductVariant {
  @Prop({ required: true, trim: true })
  name: string;

  @Prop({ required: true, trim: true })
  value: string;

  @Prop({ required: true, min: 0 })
  price: number;

  @Prop({ required: true, min: 0, default: 0 })
  stock: number;

  @Prop()
  image?: string;
}

export class ProductSpec {
  @Prop({ required: true, trim: true })
  key: string;

  @Prop({ required: true, trim: true })
  value: string;
}

export class BulkPricing {
  @Prop({ required: true, min: 1 })
  minQty: number;

  @Prop({ required: true, min: 0 })
  price: number;
}

export type BadgeType = 'hot' | 'new' | 'sale';

// ─── Main product document ─────────────────────────────────────────────────────

@DBSchema({
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true },
  suppressReservedKeysWarning: true,
})
export class Product extends Document {
  @Prop({ required: true, trim: true })
  name: string;

  @Prop({ required: true, trim: true })
  bnName: string;

  @Prop({
    required: true,
    unique: true,
    lowercase: true,
    trim: true,
    index: true,
  })
  slug: string;

  @Prop({ required: true })
  description: string;

  @Prop({ trim: true })
  bnDescription?: string;

  @Prop([{ type: String, trim: true }])
  features: string[];

  // Categorisation
  @Prop({
    type: Schema.Types.ObjectId,
    ref: 'Category',
    required: true,
    index: true,
  })
  category: Types.ObjectId;

  @Prop({ type: Schema.Types.ObjectId, ref: 'Brand', index: true })
  brand?: Types.ObjectId;

  @Prop([{ type: String, lowercase: true, trim: true }])
  tags: string[];

  // Pricing
  @Prop({ required: true, min: 0 })
  price: number;

  @Prop({ min: 0 })
  originalPrice?: number;

  @Prop({ min: 0, max: 100 })
  discountPercent?: number;

  // Unit / wholesale
  @Prop({ default: 'piece', trim: true })
  unit: string;

  @Prop({ default: 1, min: 1 })
  minOrder: number;

  @Prop({ required: false })
  thumbnail: string;

  @Prop()
  thumbnailPublicId: string;

  @Prop({ type: [Ingredient], default: [] })
  ingredients: Ingredient[];

  // Ratings (denormalised from Review)
  @Prop({ default: 0, min: 0, max: 5 })
  ratingAvg: number;

  @Prop({ default: 0, min: 0 })
  ratingCount: number;

  // Flags
  @Prop({ default: false, index: true })
  isFeatured: boolean;

  @Prop({ default: false })
  isNew: boolean;

  @Prop({ type: String, enum: ['hot', 'new', 'sale'], default: undefined })
  badge?: BadgeType;

  // SEO
  @Prop({ trim: true })
  metaTitle?: string;

  @Prop({ trim: true })
  metaDescription?: string;

  // Status
  @Prop({ default: true, index: true })
  isActive: boolean;

  // Virtuals will be added via schema
  effectiveDiscount?: number;

  createdAt: Date;
  updatedAt: Date;
}

export const ProductSchema = SchemaFactory.createForClass(Product);

// ─── Virtuals ──────────────────────────────────────────────────────────────────
ProductSchema.virtual('effectiveDiscount').get(function () {
  if (this.discountPercent) return this.discountPercent;
  if (this.originalPrice && this.originalPrice > this.price) {
    return Math.round(
      ((this.originalPrice - this.price) / this.originalPrice) * 100,
    );
  }
  return 0;
});

// ─── Indexes ───────────────────────────────────────────────────────────────────

ProductSchema.index({ name: 'text', description: 'text', tags: 'text' }); // full-text search
ProductSchema.index({ category: 1, isActive: 1, price: 1 });
ProductSchema.index({ isFeatured: 1, isActive: 1 });

// ─── Pre-save: auto-compute discountPercent ────────────────────────────────────

ProductSchema.pre('save', function () {
  if (
    this.originalPrice &&
    this.originalPrice > this.price &&
    !this.discountPercent
  ) {
    this.discountPercent = Math.round(
      ((this.originalPrice - this.price) / this.originalPrice) * 100,
    );
  }
});
