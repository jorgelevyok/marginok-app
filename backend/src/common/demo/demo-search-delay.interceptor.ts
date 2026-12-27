import {
  type CallHandler,
  type ExecutionContext,
  Injectable,
  type NestInterceptor,
} from '@nestjs/common';
import type { Request } from 'express';
import { type Observable, timer } from 'rxjs';
import { switchMap } from 'rxjs/operators';
import { getDemoSearchDelayMs } from './demo-search-delay.js';

@Injectable()
export class DemoSearchDelayInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const request = context.switchToHttp().getRequest<Request>();
    const delayMs = getDemoSearchDelayMs(request.query.search);

    if (delayMs === null) {
      return next.handle();
    }

    return timer(delayMs).pipe(switchMap(() => next.handle()));
  }
}
