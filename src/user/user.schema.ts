// user.schema.ts
import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

// ─── Address subdocument ──────────────────────────────────────────────────────
@Schema({
  _id: true,
  id: false,
})
export class Address {
  @Prop({ required: true, trim: true })
  label: string; // "Home", "Office", "Warehouse"

  @Prop({ required: true, trim: true })
  fullName: string;

  @Prop({ required: true, trim: true })
  phone: string;

  @Prop({ required: true, trim: true })
  street: string;

  @Prop({ required: true, trim: true })
  area: string;

  @Prop({ required: true, trim: true, default: 'Dhaka' })
  city: string;

  @Prop({ required: true, trim: true })
  district: string;

  @Prop({ trim: true })
  postalCode?: string;

  @Prop({ default: false })
  isDefault: boolean;
}

export const AddressSchema = SchemaFactory.createForClass(Address);

// ─── User document ────────────────────────────────────────────────────────────
@Schema({
  timestamps: true,
  toJSON: {
    virtuals: true,
    transform: (_doc, ret: any) => {
      delete ret.passwordHash;
      delete ret.__v;
      return ret;
    },
  },
  toObject: { virtuals: true },
})
export class User extends Document {
  @Prop({ required: true, trim: true })
  name: string;

  @Prop({
    required: true,
    unique: true,
    lowercase: true,
    trim: true,
    index: true,
  })
  email: string;

  @Prop({ required: true, trim: true, unique: true, index: true })
  phone: string;

  @Prop({ required: false, select: false })
  passwordHash?: string; // ✅ This is correct

  @Prop()
  avatar?: string;

  @Prop({
    type: String,
    enum: ['customer', 'admin', 'vendor'],
    default: 'customer',
    index: true,
  })
  role: 'customer' | 'admin' | 'vendor';

  @Prop({ trim: true })
  companyName?: string;

  @Prop({ trim: true })
  tradeLicenseNo?: string;

  @Prop({ type: [AddressSchema], default: [] })
  addresses: Address[];

  @Prop({ default: 0, min: 0 })
  rewardPoints: number;

  @Prop({
    type: String,
    enum: ['bronze', 'silver', 'gold', 'platinum'],
    default: 'bronze',
  })
  rewardTier: 'bronze' | 'silver' | 'gold' | 'platinum';

  @Prop({ sparse: true, index: true })
  googleId?: string;

  @Prop({ sparse: true, index: true })
  appleId?: string;

  @Prop({ default: false })
  isEmailVerified: boolean;

  @Prop({ default: false })
  isPhoneVerified: boolean;

  @Prop({
    type: String,
    enum: ['active', 'inactive', 'suspended'],
    default: 'inactive',
  })
  status: 'active' | 'inactive' | 'suspended';

  @Prop({ type: [{ type: Types.ObjectId, ref: 'Product' }], default: [] })
  wishlist: Types.ObjectId[];
}

// Create the schema factory
export const UserSchema = SchemaFactory.createForClass(User);
