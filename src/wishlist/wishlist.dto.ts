import { ApiProperty } from '@nestjs/swagger';
import { IsMongoId, IsOptional, IsBoolean } from 'class-validator';
import { Types } from 'mongoose';

export class AddToWishlistDto {
  @ApiProperty({ type: String, example: '6a76c948b9d28f61c377d3a5' })
  @IsMongoId()
  productId: string;
}

// export class WishlistResponseDto {
//   @IsMongoId()
//   _id: Types.ObjectId;

//   @IsMongoId()
//   user: Types.ObjectId;

//   @IsMongoId()
//   product: Types.ObjectId;

//   @IsOptional()
//   @IsBoolean()
//   isNotified?: boolean;

//   createdAt: Date;
//   updatedAt: Date;
// }

export class WishlistProductDto {
  product: {
    _id: string;
    name: string;
    slug: string;
    thumbnail: string;
    price: number;
    rating: number;
    images: string[];
  };
  addedAt: Date;
}
