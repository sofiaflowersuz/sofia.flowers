import { type DynamicModule, Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { AdminController } from './admin/admin.controller.js';
import { AuthController } from './auth/auth.controller.js';
import { GoogleService } from './auth/google.service.js';
import { SessionService } from './auth/session.service.js';
import { StaffController } from './auth/staff.controller.js';
import { StaffService } from './auth/staff.service.js';
import { CONFIG, type Config } from './config.js';
import type { Db } from './db/database.js';
import { DB } from './db/token.js';
import { GameController } from './game/game.controller.js';
import { MeController } from './me/me.controller.js';
import { OrdersController } from './orders/orders.controller.js';
import { OrdersService } from './orders/orders.service.js';
import { PointsService } from './orders/points.service.js';
import { AdminProductsController } from './products/admin-products.controller.js';
import { BonusController } from './bonus/bonus.controller.js';
import { ProductsController } from './products/products.controller.js';

/** Dependencies are injected by explicit token, so no decorator metadata is needed from the compiler. */
@Module({})
export class AppModule {
  static with(config: Config, db: Db): DynamicModule {
    return {
      module: AppModule,
      imports: [ThrottlerModule.forRoot([{ ttl: 60_000, limit: 200 }])],
      controllers: [AuthController, ProductsController, OrdersController, MeController, GameController, AdminController, StaffController, AdminProductsController, BonusController],
      providers: [
        { provide: CONFIG, useValue: config },
        { provide: DB, useValue: db },
        { provide: APP_GUARD, useClass: ThrottlerGuard },
        SessionService,
        StaffService,
        GoogleService,
        OrdersService,
        PointsService,
      ],
    };
  }
}
