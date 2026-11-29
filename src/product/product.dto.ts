import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { Types } from 'mongoose';
import {
  IsString,
  IsNumber,
  IsOptional,
  IsBoolean,
  IsArray,
  IsMongoId,
  Min,
  ValidateNested,
  IsInt,
  Max,
  IsUrl,
  IsDate,
  IsIn,
  IsNotEmpty,
} from 'class-validator';
import { Transform, Type } from 'class-transformer';
import { PaginationDto } from '../common/dtos/pagination.dto';

export class ProductImageDto {
  @ApiProperty({
    type: String,
    example: 'https://imagedomain.com/image.jpg',
  })
  @Transform(({ value }) => (value === '' ? undefined : value))
  @IsOptional()
  @IsUrl()
  url?: string;

  @ApiProperty({
    type: String,
    example: '87654',
  })
  @IsString()
  publicId: string;
}

export class IngredientDto {
  @ApiProperty({
    type: String,
    example: '8 piece mutton',
  })
  @IsString()
  name: string;

  @ApiProperty({
    type: String,
    example: '8 piece mutton',
  })
  @IsString()
  bnName: string;
}

export class CreateProductDto {
  @ApiProperty({
    type: String,
    example: 'Mutton Kacchi',
  })
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiProperty({
    type: String,
    example: 'পোলাও মাটন কাচ্চি',
  })
  @IsString()
  @IsNotEmpty()
  bnName: string;

  @ApiProperty({
    type: String,
    example: 'mutton-kacchi',
  })
  @IsString()
  @IsNotEmpty()
  slug: string;

  @ApiProperty({
    type: String,
    example: 'Very useful phone and excelent service',
  })
  @IsString()
  @IsNotEmpty()
  description: string;

  @ApiPropertyOptional({
    type: String,
    example: 'Very useful phone and excelent service',
  })
  @IsOptional()
  @IsString()
  bnDescription?: string;

  @ApiProperty({
    type: Types.ObjectId,
    example: '697de71156bf71db34138c11',
  })
  @IsMongoId()
  @IsNotEmpty()
  category: string;

  @ApiPropertyOptional({
    type: [String],
    example: ['android', 'smartphone'],
  })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  tags?: string[];

  @ApiProperty({
    type: Number,
    example: 45000,
  })
  @IsNumber()
  @Min(0)
  price: number;

  @ApiPropertyOptional({
    type: Number,
    example: 50000,
  })
  @IsOptional()
  @IsNumber()
  @Min(0)
  originalPrice?: number;

  @ApiProperty({
    type: Number,
    example: 30,
  })
  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(100)
  discountPercent?: number;

  @ApiPropertyOptional({
    type: Number,
    example: 30,
  })
  @IsOptional()
  @IsString()
  unit?: string;

  @ApiProperty({
    type: Number,
    example: 45000,
  })
  @IsOptional()
  @IsNumber()
  @Min(1)
  minOrder?: number;

  @ApiProperty({
    type: String,
    example: 'https://imagedomain.com/image.jpg',
  })
  @IsUrl()
  thumbnail: string;

  @ApiProperty({
    type: String,
    example: '35012',
  })
  @IsOptional()
  @IsString()
  thumbnailPublicId: string;

  @ApiProperty({
    type: Boolean,
    example: false,
  })
  @IsOptional()
  @IsBoolean()
  hasVariants?: boolean;

  @ApiProperty({
    type: [IngredientDto],
  })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => IngredientDto)
  ingredients?: IngredientDto[];

  @ApiPropertyOptional({
    type: Boolean,
    example: false,
  })
  @IsOptional()
  @IsBoolean()
  isFeatured?: boolean;

  @ApiProperty({
    type: Boolean,
    example: false,
  })
  @IsOptional()
  @IsBoolean()
  isNew?: boolean;

  @ApiPropertyOptional({
    type: String,
    example: 'new',
  })
  @Transform(({ value }) => (value === '' ? undefined : value))
  @IsOptional()
  @IsIn(['hot', 'new', 'sale'])
  badge?: 'hot' | 'new' | 'sale';

  @ApiProperty({
    type: String,
    example: 'oneplus smart phone',
  })
  @IsOptional()
  @IsString()
  metaTitle?: string;

  @ApiProperty({
    type: String,
    example: 'oneplus smart phone for everyone',
  })
  @IsOptional()
  @IsString()
  metaDescription?: string;
}

export class UpdateProductDto extends PartialType(CreateProductDto) {
  @ApiPropertyOptional({
    type: Boolean,
    example: false,
  })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

export class UpdateProductImageDto {
  @ApiPropertyOptional({
    type: String,
    example: 'add',
  })
  @Transform(({ value }) => (value === '' ? undefined : value))
  @IsOptional()
  @IsIn(['add', 'remove'])
  type: 'add' | 'remove';
}

export class ProductQueryDto extends PaginationDto {
  @ApiPropertyOptional() @IsOptional() @IsString() q?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() category?: string;
  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  @Type(() => Number)
  minPrice?: number;
  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  @Type(() => Number)
  maxPrice?: number;
  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  @Type(() => Number)
  minRating?: number;
  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  @Type(() => Boolean)
  isActive?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  @Type(() => Boolean)
  hasDiscount?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  @Type(() => Boolean)
  isFeatured?: boolean;

  @ApiPropertyOptional({
    enum: [
      'price_asc',
      'price_desc',
      'rating',
      'newest',
      'discount',
      'popular',
    ],
  })
  @IsOptional()
  @IsString()
  sort?: string;
}

export class BulkUploadDto {
  products: CreateProductDto[];
}
