// src/orders/orders.controller.ts
import {
  Controller,
  Get,
  Post,
  Body,
  Put,
  Param,
  Delete,
  Query,
  HttpCode,
  HttpStatus,
  UseGuards,
  Patch,
  Req,
} from '@nestjs/common';
import { OrderService } from './order.service';
import {
  CreateOrderDto,
  MyOrderQueryDto,
  OrderQueryDto,
  UpdateOrderStatusDto,
  UpdatePaymentStatusDto,
} from './order.dto';
import { CurrentUser } from 'src/common/decorators';
import { ApiBearerAuth, ApiQuery, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard, RolesGuard } from 'src/common/guards';

@ApiTags('Orders')
@ApiBearerAuth('JWT')
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('orders')
export class OrderController {
  constructor(private readonly ordersService: OrderService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  create(@CurrentUser() user: any, @Body() dto: CreateOrderDto) {
    return this.ordersService.create(dto, user._id.toString());
  }

  @ApiQuery({
    name: 'status',
    example: 'pending',
    required: false,
  })
  @Get()
  async findAll(@Query() query: OrderQueryDto) {
    const orders = await this.ordersService.findAll(query);
    return {
      success: true,
      message: 'Orders retrieved successfully',
      data: orders,
    };
  }

  @Get('stats')
  async getStats(@Query() query: any) {
    const stats = await this.ordersService.getOrderStats(query);
    return {
      success: true,
      message: 'Order statistics retrieved',
      data: stats,
    };
  }

  @Get('user/:userId')
  async findByUser(@Param('userId') userId: string) {
    const orders = await this.ordersService.findByUser(userId);
    return {
      success: true,
      message: 'User orders retrieved successfully',
      data: orders,
    };
  }

  @Get('my')
  async findMyOrders(@Req() req: any, @Query() query: MyOrderQueryDto) {
    return this.ordersService.findByUser(req.user._id, query);
  }

  @Get(':id')
  async findOne(@Param('id') id: string) {
    const order = await this.ordersService.findOne(id);
    return {
      success: true,
      message: 'Order retrieved successfully',
      data: order,
    };
  }

  @Get('number/:orderNumber')
  async findByOrderNumber(@Param('orderNumber') orderNumber: string) {
    const order = await this.ordersService.findByOrderNumber(orderNumber);
    return {
      success: true,
      message: 'Order retrieved successfully',
      data: order,
    };
  }

  @Patch(':id/status')
  async updateStatus(
    @Param('id') id: string,
    @Body() updateDto: UpdateOrderStatusDto,
  ) {
    const order = await this.ordersService.updateStatus(id, updateDto);
    return {
      success: true,
      message: 'Order status updated successfully',
      data: order,
    };
  }

  @Patch(':id/payment')
  async updatePaymentStatus(
    @Param('id') id: string,
    @Body() updateDto: UpdatePaymentStatusDto,
  ) {
    const order = await this.ordersService.updatePaymentStatus(
      id,
      updateDto.paymentStatus as any,
      updateDto.transactionId,
    );
    return {
      success: true,
      message: 'Payment status updated successfully',
      data: order,
    };
  }

  @Post(':id/cancel')
  async cancelOrder(
    @Param('id') id: string,
    @Body() body: { reason: string; userId: string },
  ) {
    const order = await this.ordersService.cancelOrder(
      id,
      body.reason,
      body.userId as any,
    );
    return {
      success: true,
      message: 'Order cancelled successfully',
      data: order,
    };
  }

  // @Get('status/count')
  // async getStatusCount() {
  //   const statsCount = await this.ordersService.getOrderStatusCount();
  //   return {
  //     success: true,
  //     message: 'Order statistics retrieved',
  //     data: statsCount,
  //   };
  // }
}
