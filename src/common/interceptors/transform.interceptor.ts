import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';

@Injectable()
export class TransformInterceptor implements NestInterceptor {
  intercept(_context: ExecutionContext, next: CallHandler): Observable<any> {
    return next.handle().pipe(
      map((data) => {
        // If the handler already returned an ApiResponse shape, pass through
        if (data && typeof data === 'object' && 'success' in data) return data;

        return {
          success: true,
          message: 'OK',
          data: data ?? null,
        };
      }),
    );
  }
}
