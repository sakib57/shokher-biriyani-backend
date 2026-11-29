import { Injectable, HttpException, HttpStatus } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Wishlist } from './wishlist.schema';
import { Product } from 'src/product/product.schema';

@Injectable()
export class WishlistService {
  constructor(
    @InjectModel(Wishlist.name) private wishlistModel: Model<Wishlist>,
    @InjectModel(Product.name) private productModel: Model<Product>,
  ) {}

  // Add product to wishlist
  async addToWishlist(userId: string, productId: string): Promise<Wishlist> {
    try {
      // Check if product exists and is active
      const product = await this.productModel.findOne({
        _id: productId,
        isActive: true,
      });

      if (!product) {
        throw new HttpException(
          'Product not found or inactive',
          HttpStatus.NOT_FOUND,
        );
      }

      // Check if already in wishlist
      const existing = await this.wishlistModel.findOne({
        user: new Types.ObjectId(userId),
        product: new Types.ObjectId(productId),
      });

      if (existing) {
        throw new HttpException(
          'Product already in wishlist',
          HttpStatus.CONFLICT,
        );
      }

      // Add to wishlist
      const wishlistItem = new this.wishlistModel({
        user: new Types.ObjectId(userId),
        product: new Types.ObjectId(productId),
      });

      return await wishlistItem.save();
    } catch (error: any) {
      if (error instanceof HttpException) throw error;
      throw new HttpException(
        `Failed to add to wishlist: ${error.message}`,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  // Remove from wishlist
  async removeFromWishlist(userId: string, productId: string): Promise<void> {
    try {
      const result = await this.wishlistModel.deleteOne({
        user: new Types.ObjectId(userId),
        product: new Types.ObjectId(productId),
      });

      if (result.deletedCount === 0) {
        throw new HttpException(
          'Product not found in wishlist',
          HttpStatus.NOT_FOUND,
        );
      }
    } catch (error: any) {
      if (error instanceof HttpException) throw error;
      throw new HttpException(
        `Failed to remove from wishlist: ${error.message}`,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  // Get user's wishlist with product details
  async getWishlist(userId: string, page: number = 1, limit: number = 10) {
    try {
      const skip = (page - 1) * limit;

      const [wishlistItems, total] = await Promise.all([
        this.wishlistModel
          .find({ user: new Types.ObjectId(userId) })
          .populate({
            path: 'product',
            select:
              'name slug category brand thumbnail price rating images isActive',
            match: { isActive: true }, // শুধু active products দেখাবে
            populate: [
              {
                path: 'category',
                select: 'name slug icon parent',
              },
              {
                path: 'brand',
                select: 'name slug',
              },
            ],
          })
          .sort({ createdAt: -1 })
          .skip(skip)
          .limit(limit)
          .exec(),
        this.wishlistModel.countDocuments({
          user: new Types.ObjectId(userId),
        }),
      ]);

      // Filter out products that are null (inactive/deleted)
      const validItems = wishlistItems.filter((item) => item.product !== null);

      return {
        items: validItems,
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      };
    } catch (error: any) {
      throw new HttpException(
        `Failed to get wishlist: ${error.message}`,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  // Check if product is in wishlist
  async isInWishlist(userId: string, productId: string): Promise<boolean> {
    try {
      const count = await this.wishlistModel.countDocuments({
        user: new Types.ObjectId(userId),
        product: new Types.ObjectId(productId),
      });
      return count > 0;
    } catch (error: any) {
      return false;
    }
  }

  // Get wishlist count for a user
  async getWishlistCount(userId: string): Promise<number> {
    try {
      return await this.wishlistModel.countDocuments({
        user: new Types.ObjectId(userId),
      });
    } catch (error: any) {
      return 0;
    }
  }

  // Get wishlist product IDs (for bulk check)
  async getWishlistProductIds(userId: string): Promise<string[]> {
    try {
      const items = await this.wishlistModel
        .find({
          user: new Types.ObjectId(userId),
        })
        .select('product')
        .exec();

      return items.map((item) => item.product.toString());
    } catch (error: any) {
      return [];
    }
  }

  // Clear entire wishlist
  async clearWishlist(userId: string): Promise<void> {
    try {
      await this.wishlistModel.deleteMany({
        user: new Types.ObjectId(userId),
      });
    } catch (error: any) {
      throw new HttpException(
        `Failed to clear wishlist: ${error.message}`,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  // Get wishlist with pagination and filter
  async getWishlistWithFilters(
    userId: string,
    filters: {
      page?: number;
      limit?: number;
      sortBy?: string;
      sortOrder?: 'asc' | 'desc';
      minPrice?: number;
      maxPrice?: number;
    },
  ) {
    try {
      const page = filters.page || 1;
      const limit = filters.limit || 10;
      const skip = (page - 1) * limit;
      const sortOrder = filters.sortOrder === 'asc' ? 1 : -1;
      const sortField = filters.sortBy || 'createdAt';

      // Build query for products
      const productFilter: any = { isActive: true };
      if (filters.minPrice) productFilter.price = { $gte: filters.minPrice };
      if (filters.maxPrice) {
        productFilter.price = {
          ...productFilter.price,
          $lte: filters.maxPrice,
        };
      }

      // Get wishlist items with product filtering
      const wishlistItems = await this.wishlistModel
        .find({ user: new Types.ObjectId(userId) })
        .populate({
          path: 'product',
          select:
            'name slug category brand thumbnail price rating images isActive',
          match: { isActive: true }, // শুধু active products দেখাবে
          populate: [
            {
              path: 'category',
              select: 'name slug icon parent',
            },
            {
              path: 'brand',
              select: 'name slug',
            },
          ],
        })
        .sort({ [sortField]: sortOrder })
        .skip(skip)
        .limit(limit)
        .exec();

      // Filter out null products
      const validItems = wishlistItems.filter((item) => item.product !== null);

      // Get total count (with filter)
      const total = await this.wishlistModel.countDocuments({
        user: new Types.ObjectId(userId),
      });

      return {
        items: validItems,
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      };
    } catch (error: any) {
      throw new HttpException(
        `Failed to get wishlist: ${error.message}`,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }
}
