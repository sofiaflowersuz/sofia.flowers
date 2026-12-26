import {
  type CanActivate, createParamDecorator, type ExecutionContext, HttpStatus, Inject, Injectable,
} from '@nestjs/common';
import type { Request } from 'express';
import { fail } from '../common/http.js';
import { type Customer, SessionService } from './session.service.js';
import { type Admin, StaffService } from './staff.service.js';

type AuthedRequest = Request & { customer?: Customer; admin?: Admin };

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

/** Signing in with Google is only half of registration: points are for customers who also left a phone number. */
@Injectable()
export class RegisteredGuard extends CustomerGuard {
  constructor(@Inject(SessionService) sessions: SessionService) {
    super(sessions);
  }

  override async canActivate(context: ExecutionContext): Promise<boolean> {
    await super.canActivate(context);
    if (!context.switchToHttp().getRequest<AuthedRequest>().customer!.phone) throw fail(HttpStatus.FORBIDDEN, 'phone_required');
    return true;
  }
}

@Injectable()
export class AdminGuard implements CanActivate {
  constructor(
    @Inject(SessionService) private readonly sessions: SessionService,
    @Inject(StaffService) private readonly staff: StaffService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest<AuthedRequest>();
    const customer = await this.sessions.current(req);
    const admin = await this.staff.admin(req, customer);
    if (!admin) throw customer ? fail(HttpStatus.FORBIDDEN, 'admin_only') : fail(HttpStatus.UNAUTHORIZED, 'sign_in_required');
    req.admin = admin;
    return true;
  }
}

/** Goes after AdminGuard, on the routes that manage other staff. */
@Injectable()
export class OwnerGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    if (!context.switchToHttp().getRequest<AuthedRequest>().admin?.owner) throw fail(HttpStatus.FORBIDDEN, 'owner_only');
    return true;
  }
}

/** The signed in customer. Only valid behind CustomerGuard or RegisteredGuard. */
export const CurrentCustomer = createParamDecorator(
  (_: unknown, context: ExecutionContext) => context.switchToHttp().getRequest<AuthedRequest>().customer!,
);

/** Who is using the admin panel. Only valid behind AdminGuard. */
export const CurrentAdmin = createParamDecorator(
  (_: unknown, context: ExecutionContext) => context.switchToHttp().getRequest<AuthedRequest>().admin!,
);
