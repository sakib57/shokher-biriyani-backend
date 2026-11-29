import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { Logger, ValidationPipe } from '@nestjs/common';
// import { ResponseInterceptor } from './common/interceptors/response.interceptor';
import { ConfigService } from '@nestjs/config';
import helmet from 'helmet';
import compression from 'compression';
import { HttpExceptionFilter } from './common/filters/http-exception.filter';
import { TransformInterceptor } from './common/interceptors/transform.interceptor';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, {
    logger: ['error', 'warn', 'log', 'debug'],
  });

  const configService = app.get(ConfigService);
  const port = configService.get<number>('PORT', 9000);
  const apiPrefix = configService.get<string>('API_PREFIX', 'api/v1');
  const frontendUrl = configService.get<string>(
    'FRONTEND_URL',
    'http://localhost:3000',
  );
  const adminUrl = configService.get<string>(
    'ADMIN_URL',
    'http://localhost:3001',
  );

  // ─── Security ──────────────────────────────────────────────────────────────
  app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
  app.use(compression());

  // ─── CORS ──────────────────────────────────────────────────────────────────
  app.enableCors({
    origin: [
      frontendUrl,
      adminUrl,
      'https://aliflayla.vercel.app',
      'https://aliflayla-admin.vercel.app',
      'http://localhost:9001',
      'http://localhost:9002',
    ],
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    credentials: true,
  });

  // ─── Global prefix ─────────────────────────────────────────────────────────
  app.setGlobalPrefix(apiPrefix);

  // ─── Validation ────────────────────────────────────────────────────────────
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      transformOptions: { enableImplicitConversion: true },
    }),
  );

  // ─── Global filters & interceptors ─────────────────────────────────────────
  app.useGlobalFilters(new HttpExceptionFilter());
  app.useGlobalInterceptors(new TransformInterceptor());

  /* Global response interceptor */
  // app.useGlobalInterceptors(new ResponseInterceptor());

  // ─── Swagger ───────────────────────────────────────────────────────────────
  const swaggerConfig = new DocumentBuilder()
    .setTitle('Alif Layla API')
    .setDescription(
      'REST API for Alif Layla wholesale marketplace — storefront & admin',
    )
    .setVersion('1.0')
    .setContact(
      'Alif Layla Support',
      'https://aliflayla.com',
      'support@aliflayla.com',
    )
    .addBearerAuth(
      { type: 'http', scheme: 'bearer', bearerFormat: 'JWT', in: 'header' },
      'JWT',
    )
    .addTag('Auth', 'Authentication & token management')
    .addTag('Users', 'User profile & address management')
    .addTag('Categories', 'Category tree management')
    .addTag('Brands', 'Brand management')
    .addTag('Products', 'Product catalogue (public & admin)')
    .addTag('Orders', 'Order lifecycle management')
    .addTag('Cart', 'Shopping cart (guest & authenticated)')
    .addTag('Coupons', 'Discount coupon system')
    .addTag('Banners', 'Homepage & category banners')
    .addTag('Reviews', 'Product review & rating system')
    .addTag('Payments', 'Payment gateway integration')
    .build();

  const document = SwaggerModule.createDocument(app, swaggerConfig);
  if (process.env.NODE_ENV === 'development') {
    SwaggerModule.setup('api/docs', app, document, {
      swaggerOptions: { persistAuthorization: true },
    });
  }

  // ─── Start ─────────────────────────────────────────────────────────────────
  await app.listen(port);
  const logger = new Logger('Bootstrap');
  logger.log(
    `🚀 Alif Layla API running on http://localhost:${port}/${apiPrefix}`,
  );
  logger.log(`📖 Swagger docs at  http://localhost:${port}/api/docs`);
}
bootstrap();
