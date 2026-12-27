import {
  type CallHandler,
  type ExecutionContext,
  Injectable,
  InternalServerErrorException,
  type NestInterceptor,
} from '@nestjs/common';
import type { Request } from 'express';
import { type Observable, timer, throwError } from 'rxjs';
import { switchMap } from 'rxjs/operators';
import {
  DEMO_FAILURE_DELAY_MS,
  DEMO_FAILURE_HEADER,
  DEMO_FAILURE_MESSAGE,
  shouldTriggerDemoFailure,
} from './demo-failure.js';

@Injectable()
export class DemoFailureInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const request = context.switchToHttp().getRequest<Request>();
    const headerValue = request.headers[DEMO_FAILURE_HEADER];

    if (!shouldTriggerDemoFailure(headerValue)) {
      return next.handle();
    }

    return timer(DEMO_FAILURE_DELAY_MS).pipe(
      switchMap(() =>
        throwError(
          () => new InternalServerErrorException(DEMO_FAILURE_MESSAGE),
        ),
      ),
    );
  }
}
