import {
  Injectable,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { CreateCategoryDto, UpdateCategoryDto } from './category.dto';

@Injectable()
export class CategoryService {
  constructor(@InjectModel('Category') private categoryModel: Model<any>) {}

  // ─── Categories ────────────────────────────────────────────────────────────
  async findAllCategories(query: any) {
    const { forHome, activeOnly } = query;

    const filter: any = {
      parent: null,
    };

    if (forHome?.trim().toLowerCase() === 'true') {
      filter.forHome = true;
      filter.isActive = true;
    }

    if (activeOnly?.trim().toLowerCase() === 'true') {
      filter.isActive = true;
    }

    return this.categoryModel.aggregate([
      // 1. Parent categories
      {
        $match: filter,
      },

      // 2. Get children + each child's product count
      {
        $lookup: {
          from: 'categories',
          let: {
            parentId: '$_id',
          },
          pipeline: [
            {
              $match: {
                $expr: {
                  $eq: ['$parent', '$$parentId'],
                },
              },
            },

            // Child product count
            {
              $lookup: {
                from: 'products',
                let: {
                  childCategoryId: '$_id',
                },
                pipeline: [
                  {
                    $match: {
                      $expr: {
                        $eq: ['$category', '$$childCategoryId'],
                      },
                    },
                  },
                  {
                    $count: 'count',
                  },
                ],
                as: 'productCountData',
              },
            },

            // Add child productCount
            {
              $addFields: {
                productCount: {
                  $ifNull: [
                    {
                      $arrayElemAt: ['$productCountData.count', 0],
                    },
                    0,
                  ],
                },
              },
            },

            // Only required fields
            {
              $project: {
                _id: 1,
                name: 1,
                icon: 1,
                slug: 1,
                parent: 1,
                productCount: 1,
              },
            },
          ],
          as: 'children',
        },
      },

      // 3. Parent + child category IDs
      {
        $addFields: {
          categoryIds: {
            $concatArrays: [['$_id'], '$children._id'],
          },
        },
      },

      // 4. Count products of parent + children
      {
        $lookup: {
          from: 'products',
          let: {
            categoryIds: '$categoryIds',
          },
          pipeline: [
            {
              $match: {
                $expr: {
                  $in: ['$category', '$$categoryIds'],
                },
              },
            },
            {
              $count: 'count',
            },
          ],
          as: 'productCountData',
        },
      },

      // 5. Parent total count
      {
        $addFields: {
          productCount: {
            $ifNull: [
              {
                $arrayElemAt: ['$productCountData.count', 0],
              },
              0,
            ],
          },
        },
      },

      // 6. Cleanup
      {
        $project: {
          categoryIds: 0,
          productCountData: 0,
        },
      },

      // 7. Sort
      {
        $sort: {
          sortOrder: 1,
          name: 1,
        },
      },
    ]);
  }

  async findCategoryBySlug(slug: string) {
    const cat = await this.categoryModel
      .findOne({ slug, isActive: true })
      .lean();
    if (!cat) throw new NotFoundException('Category not found');
    return cat;
  }

  async createCategory(dto: CreateCategoryDto) {
    const exists = await this.categoryModel.findOne({ slug: dto.slug });
    if (exists) throw new ConflictException('Slug already in use');

    let ancestors: any[] = [];
    if (dto.parentId) {
      const parent: any = await this.categoryModel
        .findById(dto.parentId)
        .lean();
      if (!parent) throw new NotFoundException('Parent category not found');
      ancestors = [
        ...(parent as any).ancestors,
        {
          _id: parent._id,
          name: (parent as any).name,
          slug: (parent as any).slug,
        },
      ];
    }

    return this.categoryModel.create({
      ...dto,
      parent: dto.parentId ?? null,
      ancestors,
    });
  }

  async updateCategory(id: string, dto: UpdateCategoryDto) {
    const cat = await this.categoryModel
      .findByIdAndUpdate(id, dto, { returnDocument: 'after' })
      .lean();
    if (!cat) throw new NotFoundException();
    return cat;
  }

  async deleteCategory(id: string) {
    const cat = await this.categoryModel.findByIdAndDelete(id);
    if (!cat) throw new NotFoundException();
    return { message: 'Category deleted' };
  }
}
