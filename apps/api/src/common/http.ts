import { BadRequestException, HttpException, HttpStatus, type PipeTransform } from '@nestjs/common';
import type { ZodType } from 'zod';

/** Every error the site can translate carries a short `code`. */
export function fail(status: HttpStatus, code: string): HttpException {
  return new HttpException({ code }, status);
}

export class ZodPipe<T> implements PipeTransform<unknown, T> {
  constructor(private readonly schema: ZodType<T>) {}

  transform(value: unknown): T {
    const result = this.schema.safeParse(value);
    if (result.success) return result.data;
    throw new BadRequestException({
      code: 'invalid_input',
      fields: result.error.issues.map((issue) => issue.path.join('.')),
    });
  }
}

export const PAGE_SIZE = 20;

/** Query PAGE_SIZE + 1 rows, then let this decide whether another page exists. */
export function toPage<T>(rows: T[], page: number): { items: T[]; nextPage: number | null } {
  return { items: rows.slice(0, PAGE_SIZE), nextPage: rows.length > PAGE_SIZE ? page + 1 : null };
}
