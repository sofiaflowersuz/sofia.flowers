import {
  type CanActivate, createParamDecorator, type ExecutionContext, HttpStatus, Inject, Injectable,
} from '@nestjs/common';
import type { Request } from 'express';
import { fail } from '../common/http.js';
import { type Customer, SessionService } from './session.service.js';

type AuthedRequest = Request & { customer?: Customer };

@Injectable()
export class CustomerGuard implements CanActivate {
  constructor(@Inject(SessionService) private readonly sessions: SessionService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest<AuthedRequest>();
    const customer = await this.sessions.current(req);
    if (!customer) throw fail(HttpStatus.UNAUTHORIZED, 'sign_in_required');
    req.customer = customer;
    return true;
  }
}

@Injectable()
export class AdminGuard implements CanActivate {
  constructor(@Inject(SessionService) private readonly sessions: SessionService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest<AuthedRequest>();
    const customer = await this.sessions.current(req);
    if (!customer) throw fail(HttpStatus.UNAUTHORIZED, 'sign_in_required');
    if (!this.sessions.isAdmin(customer)) throw fail(HttpStatus.FORBIDDEN, 'admin_only');
    req.customer = customer;
    return true;
  }
}

/** The signed in customer. Only valid behind one of the guards above. */
export const CurrentCustomer = createParamDecorator(
  (_: unknown, context: ExecutionContext) => context.switchToHttp().getRequest<AuthedRequest>().customer!,
);
