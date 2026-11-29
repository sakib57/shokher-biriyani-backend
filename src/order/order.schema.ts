// src/orders/schemas/order.schema.ts
import { Prop, Schema as DBSchema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types, Schema } from 'mongoose';

// ─── Subdocuments ──────────────────────────────────────────────────────────────

export class Variant {
  @Prop({ type: String, required: true })
  name: string;

  @Prop({ type: String, required: true })
  value: string;

  @Prop({ type: String, required: true })
  sku: string;

  @Prop({ type: String, required: true })
  price: string;

  @Prop({ type: String, required: false })
  image?: string;
}

export class OrderItem {
  @Prop({ type: Schema.Types.ObjectId, ref: 'Product', required: true })
  product: Types.ObjectId;

  @Prop({ type: String })
  name: string;

  @Prop({ type: String })
  thumbnail: string;

  @Prop({ type: String })
  slug: string;

  @Prop({ type: String })
  sku: string;

  @Prop({ type: String, default: 'piece' })
  unit: string;

  @Prop({ type: Variant })
  variant?: Variant;

  @Prop({ type: Number, required: true })
  price: number;

  @Prop({ type: Number })
  originalPrice: number;

  @Prop({ type: Number, required: true, min: 1 })
  quantity: number;

  @Prop({ type: Number, required: true })
  subtotal: number;
}

export class DeliveryAddress {
  @Prop({ type: String, required: true })
  fullName: string;

  @Prop({ type: String, required: true })
  phone: string;

  @Prop({ type: String, required: true })
  street: string;

  @Prop({ type: String, required: true })
  area: string;

  @Prop({ type: String, required: true })
  city: string;

  @Prop({ type: String, required: true })
  district: string;

  @Prop({ type: String })
  postalCode: string;

  @Prop({ type: String })
  label: string;
}

export class StatusHistory {
  @Prop({ type: String })
  status: string;

  @Prop({ type: String })
  note?: string;

  @Prop({ type: Schema.Types.ObjectId, ref: 'User' })
  updatedBy?: Types.ObjectId;

  @Prop({ type: Date, default: Date.now })
  timestamp: Date;
}

// ─── Main Order Document ─────────────────────────────────────────────────────

export type PaymentMethod = 'bkash' | 'nagad' | 'card' | 'bank' | 'cod';
export type PaymentStatus = 'unpaid' | 'paid' | 'partially_paid' | 'refunded';
export type OrderStatus =
  | 'pending'
  | 'confirmed'
  | 'processing'
  | 'shipped'
  | 'delivered'
  | 'cancelled'
  | 'refunded';

@DBSchema({
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true },
})
export class Order extends Document {
  @Prop({ type: String, unique: true, index: true })
  orderNumber: string;

  @Prop({
    type: Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true,
  })
  user: Types.ObjectId;

  @Prop({ type: [OrderItem], required: true })
  items: OrderItem[];

  @Prop({ type: DeliveryAddress, required: true })
  deliveryAddress: DeliveryAddress;

  @Prop({ type: Number, required: true })
  subtotal: number;

  @Prop({ type: Number, default: 0 })
  deliveryFee: number;

  @Prop({ type: Number, default: 0 })
  discount: number;

  @Prop({ type: Number, default: 0 })
  tax: number;

  @Prop({ type: Number, required: true })
  grandTotal: number;

  @Prop({ type: String })
  couponCode: string;

  @Prop({ type: Number, default: 0 })
  couponDiscount: number;

  @Prop({
    type: String,
    enum: ['bkash', 'nagad', 'card', 'bank', 'cod'],
    required: true,
  })
  paymentMethod: PaymentMethod;

  @Prop({
    type: String,
    enum: ['unpaid', 'paid', 'partially_paid', 'refunded'],
    default: 'unpaid',
  })
  paymentStatus: PaymentStatus;

  @Prop({ type: String })
  paymentTransactionId: string;

  @Prop({ type: Date })
  paidAt: Date;

  @Prop({
    type: String,
    enum: [
      'pending',
      'confirmed',
      'processing',
      'shipped',
      'delivered',
      'cancelled',
      'refunded',
    ],
    default: 'pending',
    index: true,
  })
  status: OrderStatus;

  @Prop({ type: [StatusHistory], default: [] })
  statusHistory: StatusHistory[];

  @Prop({ type: String })
  trackingNumber: string;

  @Prop({ type: Date })
  estimatedDeliveryDate: Date;

  @Prop({ type: Date })
  deliveredAt: Date;

  @Prop({ type: String })
  customerNote: string;

  @Prop({ type: String })
  adminNote: string;

  @Prop({ type: Date })
  cancelledAt: Date;

  @Prop({ type: String })
  cancelReason: string;

  // Virtuals will be added through schema
  isDelivered?: boolean;
  isCancelled?: boolean;
  canBeCancelled?: boolean;

  createdAt: Date;
  updatedAt: Date;
}

export const OrderSchema = SchemaFactory.createForClass(Order);

// ─── Virtuals ─────────────────────────────────────────────────────────────────

OrderSchema.virtual('isDelivered').get(function () {
  return this.status === 'delivered';
});

OrderSchema.virtual('isCancelled').get(function () {
  return this.status === 'cancelled';
});

OrderSchema.virtual('canBeCancelled').get(function () {
  return ['pending', 'confirmed'].includes(this.status);
});

// ─── Indexes ─────────────────────────────────────────────────────────────────

OrderSchema.index({ user: 1, createdAt: -1 });
OrderSchema.index({ status: 1, createdAt: -1 });
// OrderSchema.index({ orderNumber: 1 });

// ─── Pre-save Middleware ─────────────────────────────────────────────────────

OrderSchema.pre('save', async function () {
  // @ts-ignore - this is the document being saved
  const doc = this;
  if (doc.isNew && !doc.orderNumber) {
    const d = new Date();
    const ymd = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;
    //     const count = await doc.constructor.countDocuments();
    //     doc.orderNumber = `ALF-${ymd}-${String(count + 1).padStart(5, '0')}`;
    doc.orderNumber = `ALF-${ymd}-${Date.now().toString().slice(-6)}`;
  }

  if (doc.isNew) {
    if (!doc.statusHistory) {
      doc.statusHistory = [];
    }
    doc.statusHistory.push({
      status: doc.status,
      timestamp: new Date(),
    });
  }
});
