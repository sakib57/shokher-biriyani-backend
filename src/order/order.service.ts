// src/orders/orders.service.ts
import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Order, OrderStatus, PaymentStatus } from './order.schema';
import {
  CreateOrderDto,
  MyOrderQueryDto,
  UpdateOrderStatusDto,
} from './order.dto';
import { Product } from 'src/product/product.schema';
import { paginate } from 'src/common/types';

const FREE_DELIVERY = 2000;
const DELIVERY_FEE = 60;

@Injectable()
export class OrderService {
  constructor(
    @InjectModel(Order.name) private orderModel: Model<Order>,
    @InjectModel(Product.name) private productModel: Model<Product>,
  ) {}

  async create(createOrderDto: CreateOrderDto, userId: string): Promise<Order> {
    let subtotal = createOrderDto.subtotal;
    try {
      // Validate stock before creating order
      await this.validateStock(createOrderDto.items);

      const couponDiscount = createOrderDto.couponDiscount | 0;
      const deliveryFee = subtotal >= FREE_DELIVERY ? 0 : DELIVERY_FEE;
      const grandTotal = subtotal + deliveryFee - couponDiscount;

      // const order = new this.orderModel(createOrderDto);
      const orderDoc = new this.orderModel({
        user: userId,
        items: createOrderDto.items,
        deliveryAddress: createOrderDto.deliveryAddress,
        subtotal,
        couponDiscount: createOrderDto.couponDiscount,
        deliveryFee,
        grandTotal,
        paymentMethod: createOrderDto.paymentMethod,
        customerNote: createOrderDto.customerNote,
      });
      const savedOrder = await orderDoc.save();
      // Update product stock (can be done via queue)
      await this.updateProductStock(savedOrder.items);

      return orderDoc;
    } catch (error: any) {
      throw new BadRequestException(`Failed to create order: ${error.message}`);
    }
  }

  // async findAll(query: any = {}): Promise<any> {
  //   const { page = 1, limit = 10, sort } = query;

  //   const sortMap: Record<string, any> = {
  //     newest: { createdAt: -1 },
  //   };

  //   const filter: any = {};
  //   if (query.status && query.status != 'all') {
  //     filter.status = query.status;
  //   }

  //   const sortObj = sortMap[sort ?? ''] ?? { createdAt: -1 };

  //   const [items, total] = await Promise.all([
  //     this.orderModel
  //       .find(filter)
  //       .populate('user', 'name email phone')
  //       .populate('items.product', 'name slug thumbnail')
  //       .skip((page - 1) * limit)
  //       .sort(sortObj)
  //       .limit(limit)
  //       .exec(),
  //     this.orderModel.countDocuments(filter),
  //   ]);
  //   return paginate(items, total, page, limit);
  // }
  async findAll(query: any = {}): Promise<any> {
    const { page = 1, limit = 10, sort, search = '', status } = query;
    const sortMap: Record<string, any> = {
      newest: { createdAt: -1 },
      oldest: { createdAt: 1 },
      total_high: { total: -1 },
      total_low: { total: 1 },
    };

    try {
      // Build aggregation pipeline
      const pipeline: any[] = [];

      // 1. Match stage
      const matchStage: any = {};
      if (status && status == 'refunded') {
        matchStage.paymentStatus = 'refunded';
      } else if (status && status !== 'all') {
        matchStage.status = status;
      }

      if (Object.keys(matchStage).length > 0) {
        pipeline.push({ $match: matchStage });
      }

      // 2. Lookup user
      pipeline.push({
        $lookup: {
          from: 'users',
          localField: 'user',
          foreignField: '_id',
          as: 'user',
        },
      });

      pipeline.push({
        $unwind: {
          path: '$user',
          preserveNullAndEmptyArrays: true,
        },
      });

      // 3. Lookup products
      pipeline.push({
        $lookup: {
          from: 'products',
          localField: 'items.product',
          foreignField: '_id',
          as: 'productDetails',
        },
      });

      // 4. Search filter
      if (search && search.trim()) {
        const searchRegex = { $regex: search.trim(), $options: 'i' };
        pipeline.push({
          $match: {
            $or: [
              { orderNumber: searchRegex },
              { 'user.name': searchRegex },
              { 'user.email': searchRegex },
              { 'user.phone': searchRegex },
            ],
          },
        });
      }

      const stats = await this.getOrderStatusCount();

      // 5. Get total count
      const countPipeline = [...pipeline, { $count: 'total' }];
      const [countResult] = await this.orderModel.aggregate(countPipeline);
      const total = countResult?.total || 0;

      // 6. Sorting
      const sortObj = sortMap[sort ?? ''] ?? { createdAt: -1 };
      pipeline.push({ $sort: sortObj });

      // 7. Pagination
      const skip = (page - 1) * limit;
      pipeline.push({ $skip: skip });
      pipeline.push({ $limit: Number(limit) });

      // 8. Project
      pipeline.push({
        $project: {
          _id: 1,
          orderNumber: 1,
          status: 1,
          grandTotal: 1,
          subtotal: 1,
          items: 1,
          paymentStatus: 1,
          paymentMethod: 1,
          deliveryAddress: 1,
          createdAt: 1,
          updatedAt: 1,
          'user._id': 1,
          'user.name': 1,
          'user.email': 1,
          'user.phone': 1,
          'productDetails._id': 1,
          'productDetails.name': 1,
          'productDetails.slug': 1,
          'productDetails.thumbnail': 1,
        },
      });

      const items = await this.orderModel.aggregate(pipeline);
      return paginate(items, total, page, limit, stats);
    } catch (error: any) {
      throw new Error(`Failed to fetch orders: ${error.message}`);
    }
  }

  async findOne(id: string): Promise<Order> {
    if (!Types.ObjectId.isValid(id)) {
      throw new BadRequestException('Invalid order ID');
    }

    const order = await this.orderModel
      .findById(id)
      .populate('user', 'name email phone')
      .populate('items.product', 'name slug thumbnail price')
      .populate('statusHistory.updatedBy', 'name')
      .exec();

    if (!order) {
      throw new NotFoundException(`Order with ID ${id} not found`);
    }

    return order;
  }

  async findByOrderNumber(orderNumber: string): Promise<Order> {
    const order = await this.orderModel
      .findOne({ orderNumber })
      .populate('user', 'name email phone')
      .populate('items.product', 'name slug thumbnail')
      .exec();

    if (!order) {
      throw new NotFoundException(`Order with number ${orderNumber} not found`);
    }

    return order;
  }

  async findByUser(userId: string, query: MyOrderQueryDto = {}): Promise<any> {
    if (!Types.ObjectId.isValid(userId)) {
      throw new BadRequestException('Invalid user ID');
    }

    const { page, limit = 10, status, q } = query;

    const userObjectId = new Types.ObjectId(userId);

    const filter: any = {
      user: userObjectId,
    };

    // Status filter
    if (status) {
      filter.status = status;
    }

    // Search
    if (q?.trim()) {
      const search = q.trim();

      filter.$or = [
        {
          orderNumber: {
            $regex: search,
            $options: 'i',
          },
        },
        {
          'items.name': {
            $regex: search,
            $options: 'i',
          },
        },
        {
          'items.sku': {
            $regex: search,
            $options: 'i',
          },
        },
      ];
    }

    // Base query
    const orderQuery = this.orderModel
      .find(filter)
      .populate('items.product', 'name slug thumbnail')
      .sort({ createdAt: -1 });

    // Pagination only when page is provided
    if (page !== undefined) {
      orderQuery.skip((page - 1) * limit).limit(limit);
    }

    const [items, total] = await Promise.all([
      orderQuery.exec(),

      this.orderModel.countDocuments(filter),
    ]);

    // No pagination
    if (page === undefined) {
      return items;
    }

    // Status counts
    const statusCounts = await this.orderModel.aggregate([
      {
        $match: {
          user: userObjectId,
        },
      },
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 },
        },
      },
    ]);

    const stats: Record<string, number> = {
      all: 0,
      pending: 0,
      confirmed: 0,
      processing: 0,
      shipped: 0,
      delivered: 0,
      cancelled: 0,
      refunded: 0,
    };

    statusCounts.forEach((item) => {
      stats[item._id] = item.count;
      stats.all += item.count;
    });

    return paginate(items, total, page, limit, stats);
  }

  async updateStatus(
    id: string,
    updateDto: UpdateOrderStatusDto,
  ): Promise<Order> {
    const order = await this.findOne(id);

    // Validate status transition
    this.validateStatusTransition(order.status, updateDto.status);

    order.status = updateDto.status as OrderStatus;

    // Add to status history
    order.statusHistory.push({
      status: updateDto.status,
      note: updateDto.note,
      updatedBy: updateDto.updatedBy,
      timestamp: new Date(),
    });

    // Handle specific status updates
    if (updateDto.status === 'delivered') {
      order.deliveredAt = new Date();
    }

    if (updateDto.status === 'cancelled') {
      order.cancelledAt = new Date();
      order.cancelReason = updateDto.note;
    }

    if (updateDto.trackingNumber) {
      order.trackingNumber = updateDto.trackingNumber;
    }

    if (updateDto.estimatedDeliveryDate) {
      order.estimatedDeliveryDate = updateDto.estimatedDeliveryDate;
    }

    return order.save();
  }

  async updatePaymentStatus(
    id: string,
    paymentStatus: PaymentStatus,
    transactionId?: string,
  ): Promise<Order> {
    const order = await this.findOne(id);

    order.paymentStatus = paymentStatus;

    if (transactionId) {
      order.paymentTransactionId = transactionId;
    }

    if (paymentStatus === 'paid') {
      order.paidAt = new Date();
    }

    return order.save();
  }

  async cancelOrder(
    id: string,
    reason: string,
    userId: Types.ObjectId,
  ): Promise<Order> {
    const order = await this.findOne(id);

    if (!['pending', 'confirmed', 'processing'].includes(order.status)) {
      throw new BadRequestException(
        `Order with status ${order.status} cannot be cancelled`,
      );
    }

    order.status = 'cancelled';
    order.cancelledAt = new Date();
    order.cancelReason = reason;

    order.statusHistory.push({
      status: 'cancelled',
      note: reason,
      updatedBy: userId,
      timestamp: new Date(),
    });

    // Restore product stock
    await this.restoreProductStock(order.items);

    return order.save();
  }

  async getOrderStats(query: any = {}): Promise<any> {
    const stats = await this.orderModel.aggregate([
      { $match: query },
      {
        $group: {
          _id: null,
          totalOrders: { $sum: 1 },
          totalRevenue: { $sum: '$total' },
          averageOrderValue: { $avg: '$total' },
          totalDeliveryFee: { $sum: '$deliveryFee' },
          totalDiscount: { $sum: '$discount' },
        },
      },
    ]);

    const statusWise = await this.orderModel.aggregate([
      { $match: query },
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 },
          total: { $sum: '$total' },
        },
      },
    ]);

    return {
      overview: stats[0] || {},
      statusWise,
    };
  }

  // Private helper methods
  private async validateStock(items: any[]): Promise<void> {
    // Implement stock validation logic
    // This would check product stock levels before order creation
    for (const item of items) {
      const product = await this.productModel.findById(item.product);
      if (!product)
        throw new BadRequestException(`Product ${item.name} not found`);
      if (!product.isActive)
        throw new BadRequestException(`${product.name} is no longer available`);
    }
  }

  private async updateProductStock(items: any[]): Promise<void> {
    // Implement stock deduction logic
    // Can be done synchronously or via queue
    for (const item of items) {
      await this.productModel.findByIdAndUpdate(item.product, {
        $inc: { stock: -item.quantity },
      });
    }
  }

  private async restoreProductStock(items: any[]): Promise<void> {
    // Implement stock restoration for cancelled orders
    for (const item of items) {
      await this.productModel.findByIdAndUpdate(item.product, {
        $inc: { stock: item.quantity },
      });
    }
  }

  private validateStatusTransition(
    currentStatus: string,
    newStatus: string,
  ): void {
    const validTransitions = {
      pending: ['confirmed', 'cancelled'],
      confirmed: ['processing', 'cancelled'],
      processing: ['shipped', 'cancelled'],
      shipped: ['delivered', 'cancelled'],
      delivered: ['refunded'],
      cancelled: [],
      refunded: [],
    };

    const allowed = validTransitions[currentStatus] || [];
    if (!allowed.includes(newStatus)) {
      throw new BadRequestException(
        `Cannot transition order from ${currentStatus} to ${newStatus}`,
      );
    }
  }

  private async getOrderStatusCount(): Promise<any> {
    const all = await this.orderModel.countDocuments();
    const pending = await this.orderModel.countDocuments({
      status: 'pending',
    });
    const confirmed = await this.orderModel.countDocuments({
      status: 'confirmed',
    });
    const processing = await this.orderModel.countDocuments({
      status: 'processing',
    });
    const shipped = await this.orderModel.countDocuments({
      status: 'shipped',
    });
    const delivered = await this.orderModel.countDocuments({
      status: 'delivered',
    });
    const cancelled = await this.orderModel.countDocuments({
      status: 'cancelled',
    });
    const refunded = await this.orderModel.countDocuments({
      paymentStatus: 'refunded',
    });

    // return {
    //   all,
    //   pending,
    //   confirmed,
    //   processing,
    //   shipped,
    //   delivered,
    //   refunded,
    // };

    return [
      {
        name: 'all',
        count: all,
      },
      {
        name: 'pending',
        count: pending,
      },
      {
        name: 'confirmed',
        count: confirmed,
      },
      {
        name: 'processing',
        count: processing,
      },
      {
        name: 'shipped',
        count: shipped,
      },
      {
        name: 'delivered',
        count: delivered,
      },
      {
        name: 'cancelled',
        count: cancelled,
      },
      {
        name: 'refunded',
        count: refunded,
      },
    ];
  }
}
