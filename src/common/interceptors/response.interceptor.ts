// src/common/interceptors/response.interceptor.ts
import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import { Observable, throwError } from 'rxjs';
import { catchError, map } from 'rxjs/operators';

export interface ApiResponse<T = any> {
  success: boolean;
  message: string;
  datetime: Date;
  data: T;
}

@Injectable()
export class ResponseInterceptor<T> implements NestInterceptor<
  T,
  ApiResponse<T>
> {
  intercept(
    context: ExecutionContext,
    next: CallHandler,
  ): Observable<ApiResponse<T>> {
    return next.handle().pipe(
      map((response) => {
        // If response already has the structure, return as is
        if (response && typeof response === 'object' && 'success' in response) {
          return {
            success: response.success,
            message: response.message || 'Operation successful',
            datetime: new Date(),
            data: response.data || null,
          };
        }

        // If response is a paginated response
        if (
          response &&
          typeof response === 'object' &&
          'items' in response &&
          'total' in response
        ) {
          return {
            success: true,
            message: 'Data retrieved successfully',
            datetime: new Date(),
            data: response,
          };
        }

        // Default success response
        return {
          success: true,
          message: 'Operation successful',
          datetime: new Date(),
          data: response,
        };
      }),
      catchError((error) => {
        // Format error response
        const status =
          error instanceof HttpException
            ? error.getStatus()
            : HttpStatus.INTERNAL_SERVER_ERROR;

        const message =
          error instanceof HttpException
            ? error.message
            : 'Internal server error';

        const errorResponse: ApiResponse<null> = {
          success: false,
          message: message,
          datetime: new Date(),
          data: null,
        };

        // You can add more error details if needed
        if (process.env.NODE_ENV === 'development') {
          errorResponse['error'] = {
            stack: error.stack,
            name: error.name,
          };
        }

        return throwError(() => new HttpException(errorResponse, status));
      }),
    );
  }
}
