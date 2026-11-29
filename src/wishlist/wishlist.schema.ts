import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

@Schema({ timestamps: true })
export class Wishlist extends Document {
  @Prop({
    type: Types.ObjectId,
    ref: 'User',
    required: true,
  })
  user: Types.ObjectId;

  @Prop({
    type: Types.ObjectId,
    ref: 'Product',
    required: true,
  })
  product: Types.ObjectId;

  @Prop({ default: false })
  isNotified: boolean; // price drop notification এর জন্য
}

export const WishlistSchema = SchemaFactory.createForClass(Wishlist);

// Compound index: একই user একই product বারবার add করতে পারবে না
WishlistSchema.index({ user: 1, product: 1 }, { unique: true });
