// src/modules/wishlist/wishlist.controller.ts
import {
  Controller,
  Get,
  Post,
  Delete,
  Param,
  Query,
  Body,
  UseGuards,
  Request,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import { WishlistService } from './wishlist.service';
import { JwtAuthGuard } from 'src/common/guards';
import { AddToWishlistDto } from './wishlist.dto';
import { ApiBearerAuth, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('Wishlist')
@ApiBearerAuth('JWT')
@UseGuards(JwtAuthGuard) // Authentication required
@Controller('wishlist')
export class WishlistController {
  constructor(private readonly wishlistService: WishlistService) {}

  // Add to wishlist
  @Post('add')
  async addToWishlist(
    @Request() req: any,
    @Body() addToWishlistDto: AddToWishlistDto,
  ) {
    const userId = req.user._id || req.user.id;

    const result = await this.wishlistService.addToWishlist(
      userId,
      addToWishlistDto.productId,
    );

    return {
      success: true,
      message: 'Product added to wishlist successfully',
      data: result,
    };
  }

  // Remove from wishlist
  @Delete('remove/:productId')
  async removeFromWishlist(
    @Request() req: any,
    @Param('productId') productId: string,
  ) {
    const userId = req.user._id || req.user.id;

    await this.wishlistService.removeFromWishlist(userId, productId);

    return {
      success: true,
      message: 'Product removed from wishlist successfully',
    };
  }

  // Get wishlist
  @ApiQuery({ name: 'maxPrice', required: false })
  @ApiQuery({ name: 'minPrice', required: false })
  @ApiQuery({ name: 'sortOrder', required: false })
  @ApiQuery({ name: 'sortBy', required: false })
  @ApiQuery({ name: 'limit', required: false })
  @ApiQuery({ name: 'page', required: false })
  @Get()
  async getWishlist(
    @Request() req: any,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
    @Query('sortBy') sortBy?: string,
    @Query('sortOrder') sortOrder?: 'asc' | 'desc',
    @Query('minPrice') minPrice?: string,
    @Query('maxPrice') maxPrice?: string,
  ) {
    const userId = req.user._id || req.user.id;

    const result = await this.wishlistService.getWishlistWithFilters(userId, {
      page: page ? parseInt(page) : 1,
      limit: limit ? parseInt(limit) : 10,
      sortBy,
      sortOrder,
      minPrice: minPrice ? parseFloat(minPrice) : undefined,
      maxPrice: maxPrice ? parseFloat(maxPrice) : undefined,
    });

    return {
      success: true,
      data: result.items,
      meta: {
        total: result.total,
        page: result.page,
        limit: result.limit,
        totalPages: result.totalPages,
      },
    };
  }

  // Check if product is in wishlist
  @Get('check/:productId')
  async checkWishlist(
    @Request() req: any,
    @Param('productId') productId: string,
  ) {
    const userId = req.user._id || req.user.id;

    const isInWishlist = await this.wishlistService.isInWishlist(
      userId,
      productId,
    );

    return {
      success: true,
      data: {
        isInWishlist,
      },
    };
  }

  // Get wishlist count
  @Get('count')
  async getWishlistCount(@Request() req: any) {
    const userId = req.user._id || req.user.id;

    const count = await this.wishlistService.getWishlistCount(userId);

    return {
      success: true,
      data: {
        count,
      },
    };
  }

  // Get all wishlist product IDs
  @Get('ids')
  async getWishlistIds(@Request() req: any) {
    const userId = req.user._id || req.user.id;

    const ids = await this.wishlistService.getWishlistProductIds(userId);

    return {
      success: true,
      data: {
        productIds: ids,
      },
    };
  }

  // Clear wishlist
  @Delete('clear')
  async clearWishlist(@Request() req: any) {
    const userId = req.user._id || req.user.id;

    await this.wishlistService.clearWishlist(userId);

    return {
      success: true,
      message: 'Wishlist cleared successfully',
    };
  }
}
