import {
  BadRequestException,
  HttpException,
  HttpStatus,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Product, ProductImages } from './product.schema';
import {
  CreateProductDto,
  ProductImageDto,
  ProductQueryDto,
  UpdateProductDto,
  UpdateProductImageDto,
} from './product.dto';
import { paginate } from '../common/types';
import { Category } from 'src/category/category.schema';

@Injectable()
export class ProductService {
  constructor(
    @InjectModel(Product.name) private productModel: Model<Product>,
    @InjectModel(Category.name) private categoryModel: Model<Category>,
  ) {}

  async create(createProductDto: CreateProductDto): Promise<Product> {
    // Check if name already exists
    const existingName = await this.productModel
      .findOne({ name: createProductDto.name })
      .exec();
    if (existingName) {
      throw new BadRequestException(
        `Product with name ${createProductDto.name} already exists`,
      );
    }

    // Check if slug already exists
    const existingSlug = await this.productModel
      .findOne({ slug: createProductDto.slug })
      .exec();
    if (existingSlug) {
      throw new BadRequestException(
        `Product with slug ${createProductDto.slug} already exists`,
      );
    }

    const createdProduct = new this.productModel(createProductDto);
    return await createdProduct.save();
  }

  async findAll(query?: ProductQueryDto): Promise<any> {
    const {
      page,
      limit = 20,
      q,
      category,
      minPrice,
      maxPrice,
      minRating,
      isActive,
      hasDiscount,
      isFeatured,
      sort,
    } = query ?? {};

    const filter: any = {};

    // 🔥 Search with Category and Brand
    if (q) {
      // প্রথমে category এবং brand এর ID খুঁজুন
      const categoryIds: string[] = [];
      const brandIds: string[] = [];

      // Category search
      const matchedCategories = await this.categoryModel
        .find({
          name: { $regex: q, $options: 'i' },
        })
        .select('_id')
        .lean();

      if (matchedCategories.length > 0) {
        const ids = matchedCategories.map((cat) => cat._id.toString());

        // Sub-categories ও খুঁজুন
        const childCategories = await this.categoryModel
          .find({ parent: { $in: ids } })
          .select('_id')
          .lean();

        const childIds = childCategories.map((cat) => cat._id.toString());
        categoryIds.push(...ids, ...childIds);
      }

      // Brand search

      // Build search filter with $or
      const searchConditions: any[] = [
        { name: { $regex: q, $options: 'i' } },
        { slug: { $regex: q, $options: 'i' } },
        { sku: { $regex: q, $options: 'i' } },
        { description: { $regex: q, $options: 'i' } },
        { tags: { $in: [new RegExp(q, 'i')] } },
      ];

      // Category matching
      if (categoryIds.length > 0) {
        searchConditions.push({ category: { $in: categoryIds } });
      }

      // Brand matching
      if (brandIds.length > 0) {
        searchConditions.push({ brand: { $in: brandIds } });
      }

      filter.$or = searchConditions;
    }
    // Category filter (যদি আলাদা category filter থাকে)
    if (category) {
      const childCategories = await this.categoryModel
        .find({ parent: category })
        .select('_id')
        .lean();

      const categoryIds = [
        category,
        ...childCategories.map((child) => child._id),
      ];

      filter.category = { $in: categoryIds };
    }

    if (minPrice !== undefined || maxPrice !== undefined) {
      filter.price = {};

      if (minPrice !== undefined) {
        filter.price.$gte = minPrice;
      }

      if (maxPrice !== undefined) {
        filter.price.$lte = maxPrice;
      }
    }

    if (minRating !== undefined) {
      filter.ratingAvg = { $gte: minRating };
    }

    if (isActive) filter.isActive = true;
    if (hasDiscount) filter.discountPercent = { $gt: 0 };
    if (isFeatured) filter.isFeatured = true;

    const sortMap: Record<string, any> = {
      price_asc: { price: 1 },
      price_desc: { price: -1 },
      rating: { ratingAvg: -1 },
      newest: { createdAt: -1 },
      discount: { discountPercent: -1 },
      popular: { ratingCount: -1 },
    };

    const sortObj = sortMap[sort ?? ''] ?? { createdAt: -1 };

    const productQuery = this.productModel
      .find(filter)
      .populate('category')
      .populate('brand')
      .limit(limit)
      .sort(sortObj);

    if (page !== undefined) {
      productQuery.skip((page - 1) * limit);
    }

    const [items, total, active, outOfStock, featured] = await Promise.all([
      productQuery.exec(),
      this.productModel.countDocuments(filter),
      this.productModel.countDocuments({
        ...filter,
        isActive: true,
      }),
      this.productModel.countDocuments({
        ...filter,
        stock: { $lt: 1 },
      }),
      this.productModel.countDocuments({
        ...filter,
        isFeatured: true,
      }),
    ]);

    if (page === undefined) {
      return items;
    }

    const stats = {
      active,
      outOfStock,
      featured,
    };

    return paginate(items, total, page, limit, stats);
  }

  async findOne(id: string): Promise<Product> {
    try {
      if (!Types.ObjectId.isValid(id)) {
        throw new BadRequestException(`Invalid product ID: ${id}`);
      }

      const product = await this.productModel
        .findById(id)
        .populate('category')
        .populate('brand')
        .exec();

      if (!product) {
        throw new NotFoundException(`Product with Id ${id} not found`);
      }

      return product;
    } catch (error: any) {
      if (
        error instanceof NotFoundException ||
        error instanceof BadRequestException
      ) {
        throw error;
      }
      throw new HttpException(
        `Failed to retrieve product: ${error.message}`,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  async findBySlug(slug: string): Promise<Product> {
    try {
      const product = await this.productModel
        .findOne({ slug })
        .populate('category')
        .populate('brand')
        .exec();

      if (!product) {
        throw new NotFoundException(`Product with slug ${slug} not found`);
      }

      return product;
    } catch (error: any) {
      if (
        error instanceof NotFoundException ||
        error instanceof BadRequestException
      ) {
        throw error;
      }
      throw new HttpException(
        `Failed to retrieve product: ${error.message}`,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  async update(
    id: string,
    updateProductDto: UpdateProductDto,
  ): Promise<Product> {
    if (!Types.ObjectId.isValid(id)) {
      throw new BadRequestException(`Invalid product ID: ${id}`);
    }
    // Check name uniqueness if being updated
    if (updateProductDto.name) {
      const existingName = await this.productModel
        .findOne({
          name: updateProductDto.name,
          _id: { $ne: id },
        })
        .exec();

      if (existingName) {
        throw new BadRequestException(
          `Product with name ${updateProductDto.name} already exists`,
        );
      }
    }

    // Check slug uniqueness if being updated
    if (updateProductDto.slug) {
      const existingSlug = await this.productModel
        .findOne({
          slug: updateProductDto.slug,
          _id: { $ne: id },
        })
        .exec();

      if (existingSlug) {
        throw new BadRequestException(
          `Product with slug ${updateProductDto.slug} already exists`,
        );
      }
    }

    const updatedProduct = await this.productModel
      .findByIdAndUpdate(id, updateProductDto, {
        runValidators: true,
        returnDocument: 'after',
      })
      .populate('category')
      .populate('brand')
      .exec();

    if (!updatedProduct) {
      throw new NotFoundException(`Product with ID ${id} not found`);
    }

    return updatedProduct;
  }

  async delete(id: string): Promise<{ deleted: boolean; id: string }> {
    try {
      if (!Types.ObjectId.isValid(id)) {
        throw new BadRequestException(`Invalid product ID: ${id}`);
      }

      const deletedProduct = await this.productModel
        .findByIdAndDelete(id)
        .exec();

      if (!deletedProduct) {
        throw new NotFoundException(`Product with ID ${id} not found`);
      }

      return { deleted: true, id };
    } catch (error: any) {
      if (
        error instanceof NotFoundException ||
        error instanceof BadRequestException
      ) {
        throw error;
      }
      throw new HttpException(
        `Failed to delete product: ${error.message}`,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  async search(searchTerm: string): Promise<Product[]> {
    try {
      if (!searchTerm || searchTerm.trim().length === 0) {
        throw new BadRequestException('Search term is required');
      }

      const products = await this.productModel
        .find({
          $text: { $search: searchTerm },
          isActive: true,
        })
        .populate('category')
        .populate('brand')
        .exec();

      return products;
    } catch (error: any) {
      if (error instanceof BadRequestException) {
        throw error;
      }
      throw new HttpException(
        `Failed to search products: ${error.message}`,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  async getRelatedProducts(
    productId: string,
    categoryId: string,
    tags: string[] = [],
    limit: number = 6,
  ): Promise<Product[]> {
    try {
      // First try: same category products
      let relatedProducts = await this.productModel
        .find({
          _id: { $ne: productId },
          category: categoryId,
          isActive: true,
        })
        .sort({ rating: -1, createdAt: -1 })
        .limit(limit)
        .exec();

      // If not enough, get from same tags
      if (relatedProducts.length < limit && tags.length > 0) {
        const tagProducts = await this.productModel
          .find({
            _id: { $ne: productId },
            isActive: true,
            tags: { $in: tags },
            category: { $ne: categoryId }, // Same category বাদ দিন (already আছে)
          })
          .sort({ rating: -1, createdAt: -1 })
          .limit(limit - relatedProducts.length)
          .exec();

        relatedProducts = [...relatedProducts, ...tagProducts];
      }
      // If still not enough, get latest products
      if (relatedProducts.length < limit) {
        const remainingCount = limit - relatedProducts.length;
        const existingIds = relatedProducts.map((p) => p._id);

        const latestProducts = await this.productModel
          .find({
            _id: {
              $ne: productId,
              $nin: existingIds,
            },
            isActive: true,
          })
          .sort({ createdAt: -1 })
          .limit(remainingCount)
          .exec();

        relatedProducts = [...relatedProducts, ...latestProducts];
      }

      return relatedProducts;
    } catch (error: any) {
      throw new HttpException(
        `Failed to retrieve related products: ${error.message}`,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  async getFeaturedProducts(): Promise<Product[]> {
    try {
      return this.productModel
        .find({ isFeatured: true, isActive: true })
        .sort({ createdAt: -1 })
        .limit(10)
        .exec();
    } catch (error: any) {
      throw new HttpException(
        `Failed to retrieve products: ${error.message}`,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  async getFlashSaleProducts(): Promise<Product[]> {
    try {
      const now = new Date();
      return this.productModel
        .find({
          isFlashSale: true,
          isActive: true,
          flashSaleEndsAt: { $gt: now },
        })
        .sort({ discountPercent: -1 })
        .limit(10)
        .exec();
    } catch (error: any) {
      throw new HttpException(
        `Failed to retrieve products: ${error.message}`,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }
}
