import {
  Body, Controller, Delete, Get, HttpCode, Inject, Logger, Param, ParseUUIDPipe, Post, Req, Res, UseGuards,
} from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { STAFF_LOGIN, type StaffMember } from '@sofia/shared';
import type { Request, Response } from 'express';
import { z } from 'zod';
import { ZodPipe } from '../common/http.js';
import { AdminGuard, CurrentAdmin, OwnerGuard } from './guards.js';
import { type Admin, StaffService } from './staff.service.js';

const login = z.string().trim().toLowerCase().regex(STAFF_LOGIN);
const loginSchema = z.object({ login: z.string().trim().toLowerCase().max(80), password: z.string().trim().max(200) });
const addSchema = z.object({ login, name: z.string().trim().min(1).max(80) });

@Controller()
export class StaffController {
  private readonly logger = new Logger(StaffController.name);

  constructor(@Inject(StaffService) private readonly staff: StaffService) {}

  @Post('staff/login')
  @HttpCode(204)
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  async signIn(
    @Body(new ZodPipe(loginSchema)) body: z.infer<typeof loginSchema>,
    @Res({ passthrough: true }) res: Response,
  ): Promise<void> {
    await this.staff.signIn(res, body.login, body.password);
  }

  @Post('staff/logout')
  @HttpCode(204)
  async signOut(@Req() req: Request, @Res({ passthrough: true }) res: Response): Promise<void> {
    await this.staff.signOut(req, res);
  }

  @Get('admin/staff')
  @UseGuards(AdminGuard, OwnerGuard)
  list(): Promise<StaffMember[]> {
    return this.staff.list();
  }

  @Post('admin/staff')
  @UseGuards(AdminGuard, OwnerGuard)
  async add(@CurrentAdmin() admin: Admin, @Body(new ZodPipe(addSchema)) body: z.infer<typeof addSchema>): Promise<{ password: string }> {
    const password = await this.staff.add(body.login, body.name);
    this.logger.log(`Admin ${admin.id} added staff ${body.login}`);
    return { password };
  }

  @Post('admin/staff/:id/password')
  @HttpCode(200)
  @UseGuards(AdminGuard, OwnerGuard)
  async reset(@CurrentAdmin() admin: Admin, @Param('id', ParseUUIDPipe) id: string): Promise<{ password: string }> {
    const password = await this.staff.resetPassword(id);
    this.logger.log(`Admin ${admin.id} reset the password of staff ${id}`);
    return { password };
  }

  @Delete('admin/staff/:id')
  @HttpCode(204)
  @UseGuards(AdminGuard, OwnerGuard)
  async remove(@CurrentAdmin() admin: Admin, @Param('id', ParseUUIDPipe) id: string): Promise<void> {
    await this.staff.remove(id);
    this.logger.log(`Admin ${admin.id} removed staff ${id}`);
  }
}
