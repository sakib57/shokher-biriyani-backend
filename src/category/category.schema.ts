import { Prop, Schema as DBSchema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types, Schema } from 'mongoose';

export interface Ancestor {
  _id: Types.ObjectId;
  name: string;
  slug: string;
}

@DBSchema({
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true },
})
export class Category extends Document {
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

  @Prop({ default: '🛒' })
  icon: string;

  @Prop()
  image?: string;

  @Prop({ trim: true })
  description?: string;

  @Prop({
    type: Schema.Types.ObjectId,
    ref: 'Category',
    default: null,
    index: true,
  })
  parent?: Types.ObjectId;

  @Prop([
    {
      _id: { type: Types.ObjectId, ref: 'Category' },
      name: String,
      slug: String,
    },
  ])
  ancestors: Ancestor[];

  @Prop({ default: 0, min: 0 })
  productCount: number;

  @Prop({ default: true })
  forHome: boolean;

  @Prop({ default: true })
  isActive: boolean;

  @Prop({ default: 0 })
  sortOrder: number;

  createdAt: Date;
  updatedAt: Date;
}

export const CategorySchema = SchemaFactory.createForClass(Category);

// Virtual: children
CategorySchema.virtual('children', {
  ref: 'Category',
  localField: '_id',
  foreignField: 'parent',
});
