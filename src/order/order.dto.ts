// src/orders/dto/create-order.dto.ts
import {
  IsString,
  IsNumber,
  IsArray,
  IsMongoId,
  IsOptional,
  IsEnum,
  IsDate,
  Min,
  ValidateNested,
  ArrayMinSize,
  IsEmail,
  IsPhoneNumber,
  IsBoolean,
  IsIn,
  Max,
} from 'class-validator';
import { Type } from 'class-transformer';
import { Types } from 'mongoose';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { PaginationDto } from 'src/common/dtos/pagination.dto';
import { OrderStatus } from './order.schema';

class OrderItemDto {
  @ApiProperty({ example: '69dcbe8f640f6660f10dcdaa' })
  @IsMongoId()
  product: Types.ObjectId;

  @ApiProperty({ example: 'Oneplus 9RT' })
  @IsString()
  name: string;

  @ApiProperty({ example: 'http://imagedomain.com/image.jpg' })
  @IsOptional()
  @IsString()
  thumbnail?: string;

  @ApiProperty({ example: 'oneplus-9rt' })
  @IsOptional()
  @IsString()
  slug?: string;

  @ApiProperty({ example: 'ALF-rweurw38475378' })
  @IsOptional()
  @IsString()
  sku?: string;

  @ApiProperty({ example: 'piece' })
  @IsOptional()
  @IsString()
  unit?: string;

  @ApiProperty({ example: 45000 })
  @IsNumber()
  @Min(0)
  price: number;

  @ApiProperty({ example: 50000 })
  @IsOptional()
  @IsNumber()
  @Min(0)
  originalPrice?: number;

  @ApiProperty({ example: 1 })
  @IsNumber()
  @Min(1)
  quantity: number;

  @ApiProperty({ example: 45000 })
  @IsNumber()
  @Min(0)
  subtotal: number;
}

class DeliveryAddressDto {
  @ApiProperty({ example: '6b02b73a433523473ab651c4' })
  @IsString()
  _id: string;

  @ApiProperty({ example: 'Hasan' })
  @IsString()
  fullName: string;

  @ApiProperty({ example: '01751053605' })
  @IsString()
  phone: string;

  @ApiProperty({ example: 'House #3, Road #2, Baridhara J Block' })
  @IsString()
  street: string;

  @ApiProperty({ example: 'Vatara' })
  @IsString()
  area: string;

  @ApiProperty({ example: 'Dhaka' })
  @IsString()
  city: string;

  @ApiProperty({ example: 'Dhaka' })
  @IsString()
  district: string;

  @ApiProperty({ example: '1200' })
  @IsOptional()
  @IsString()
  postalCode?: string;

  @ApiProperty({ example: 'Office' })
  @IsOptional()
  @IsString()
  label?: string;

  @ApiProperty({ example: true })
  @IsOptional()
  @IsBoolean()
  isDefault?: boolean;
}

export class CreateOrderDto {
  @ApiProperty({
    type: [OrderItemDto],
  })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => OrderItemDto)
  @ArrayMinSize(1)
  items: OrderItemDto[];

  @ApiProperty({
    type: DeliveryAddressDto,
  })
  @ValidateNested()
  @Type(() => DeliveryAddressDto)
  deliveryAddress: DeliveryAddressDto;

  @ApiProperty({
    example: 45000,
  })
  @IsNumber()
  @Min(0)
  subtotal: number;

  @ApiProperty({
    example: 60,
  })
  @IsOptional()
  @IsNumber()
  @Min(0)
  deliveryFee?: number;

  @ApiProperty({
    example: 0,
  })
  @IsOptional()
  @IsNumber()
  @Min(0)
  discount?: number;

  @ApiProperty({
    example: 0,
  })
  @IsOptional()
  @IsNumber()
  @Min(0)
  tax?: number;

  // @ApiProperty({
  //   example: 45060,
  // })
  // @IsNumber()
  // @Min(0)
  // total: number;

  @ApiProperty({
    example: 'BIJOY-50',
  })
  @IsOptional()
  @IsString()
  couponCode?: string;

  @ApiProperty({
    example: 0,
  })
  @IsOptional()
  @IsNumber()
  @Min(0)
  couponDiscount?: number;

  @ApiProperty({
    example: 'cod',
  })
  @IsEnum(['bkash', 'nagad', 'card', 'bank', 'cod'])
  paymentMethod: string;

  @ApiProperty({
    example: 'unpaid',
  })
  @IsOptional()
  @IsEnum(['unpaid', 'paid', 'partially_paid', 'refunded'])
  paymentStatus?: string;

  @ApiProperty({
    example: 'trx-235234534523',
  })
  @IsOptional()
  @IsString()
  paymentTransactionId?: string;

  @ApiProperty({
    example: new Date(),
  })
  @IsOptional()
  @IsDate()
  @Type(() => Date)
  paidAt?: Date;

  @ApiProperty({
    example: 'pending',
  })
  @IsOptional()
  @IsEnum([
    'pending',
    'confirmed',
    'processing',
    'shipped',
    'delivered',
    'cancelled',
    'refunded',
  ])
  status?: string;

  @ApiProperty({
    example: 'urgent',
  })
  @IsOptional()
  @IsString()
  customerNote?: string;
}

export class UpdateOrderStatusDto {
  @ApiProperty({ example: 'confirmed' })
  @IsEnum([
    'pending',
    'confirmed',
    'processing',
    'shipped',
    'delivered',
    'cancelled',
    'refunded',
  ])
  status: string;

  @ApiProperty({ example: 'very urgent' })
  @IsOptional()
  @IsString()
  note?: string;

  @ApiProperty({ example: '69d34918a0e4cdbbb92f1f7f' })
  @IsMongoId()
  updatedBy: Types.ObjectId;

  @ApiProperty({ example: '1234' })
  @IsOptional()
  @IsString()
  trackingNumber?: string;

  @ApiProperty({ example: new Date() })
  @IsOptional()
  @IsDate()
  estimatedDeliveryDate?: Date;
}

export class UpdatePaymentStatusDto {
  @ApiProperty({ example: 'paid' })
  @IsEnum(['paid', 'partially_paid', 'refunded'])
  paymentStatus: string;

  @ApiProperty({ example: 'ejf3453jn3j4tn345n3' })
  @IsString()
  @IsOptional()
  transactionId?: string;
}

export class OrderQueryDto extends PaginationDto {
  @ApiPropertyOptional() @IsOptional() @IsString() q?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() status?: string;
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

export class MyOrderQueryDto {
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  page?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  @Max(100)
  limit?: number;

  @IsOptional()
  @IsIn([
    'pending',
    'confirmed',
    'processing',
    'shipped',
    'delivered',
    'cancelled',
    'refunded',
  ])
  status?: OrderStatus;

  @IsOptional()
  @IsString()
  q?: string;
}
