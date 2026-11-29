import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpException,
  HttpStatus,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
  UploadedFile,
  UseInterceptors,
  BadRequestException,
  Res,
} from '@nestjs/common';
import { Response } from 'express';
import { StreamableFile } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { Express } from 'express';
import { ProductService } from './product.service';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  CreateProductDto,
  ProductQueryDto,
  UpdateProductDto,
} from './product.dto';
import { JwtAuthGuard, RolesGuard } from 'src/common/guards';
import { Roles } from 'src/common/decorators';
import { Role } from 'src/common/types';

@ApiTags('Products')
@Controller('products')
export class ProductController {
  constructor(private productService: ProductService) {}

  @Get('')
  @HttpCode(HttpStatus.OK)
  async findAll(@Query() query: ProductQueryDto) {
    return this.productService.findAll(query);
  }

  @Post('')
  @HttpCode(HttpStatus.OK)
  async create(@Body() createProductDto: CreateProductDto) {
    return this.productService.create(createProductDto);
  }

  @Get(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN)
  @ApiBearerAuth('JWT')
  @ApiOperation({ summary: '[Admin] Get category by id' })
  @HttpCode(HttpStatus.OK)
  async findOne(@Param('id') id: string) {
    return this.productService.findOne(id);
  }

  @Get(':slug/slug')
  @HttpCode(HttpStatus.OK)
  async findOneBySlug(@Param('slug') slug: string) {
    return this.productService.findBySlug(slug);
  }

  @Patch(':id')
  @HttpCode(HttpStatus.OK)
  async update(
    @Param('id') id: string,
    @Body() updateProductDto: UpdateProductDto,
  ) {
    return this.productService.update(id, updateProductDto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  async delete(@Param('id') id: string) {
    return this.productService.delete(id);
  }

  @Get(':id/related')
  async getRelatedProducts(
    @Param('id') id: string,
    @Query('limit') limit?: string,
  ) {
    // First, get the product to find its category and tags
    const product = await this.productService.findOne(id);

    if (!product) {
      throw new HttpException('Product not found', HttpStatus.NOT_FOUND);
    }

    // Get related products
    const relatedProducts = await this.productService.getRelatedProducts(
      id,
      product.category?._id.toString() || '',
      product.tags || [],
      limit ? parseInt(limit) : 6,
    );

    return {
      success: true,
      data: relatedProducts,
      message: 'Related products retrieved successfully',
      count: relatedProducts.length,
    };
  }
}
