import { z } from 'zod';
import { insertLoadSchema, insertProfileSchema, loads, profiles } from './schema';

export const errorSchemas = {
  validation: z.object({
    message: z.string(),
    field: z.string().optional(),
  }),
  notFound: z.object({
    message: z.string(),
  }),
  internal: z.object({
    message: z.string(),
  }),
};

export const api = {
  profiles: {
    get: {
      method: 'GET' as const,
      path: '/api/profiles/me',
      responses: {
        200: z.custom<typeof profiles.$inferSelect>(),
        404: errorSchemas.notFound,
      },
    },
    create: {
      method: 'POST' as const,
      path: '/api/profiles',
      input: insertProfileSchema,
      responses: {
        201: z.custom<typeof profiles.$inferSelect>(),
        400: errorSchemas.validation,
      },
    },
  },
  loads: {
    list: {
      method: 'GET' as const,
      path: '/api/loads',
      input: z.object({
        status: z.enum(["posted", "in_progress", "delivered", "cancelled"]).optional(),
        role: z.enum(["shipper", "driver"]).optional(), // 'shipper' sees their own, 'driver' sees available
      }).optional(),
      responses: {
        200: z.array(z.custom<typeof loads.$inferSelect>()),
      },
    },
    get: {
      method: 'GET' as const,
      path: '/api/loads/:id',
      responses: {
        200: z.custom<typeof loads.$inferSelect>(),
        404: errorSchemas.notFound,
      },
    },
    create: {
      method: 'POST' as const,
      path: '/api/loads',
      input: insertLoadSchema,
      responses: {
        201: z.custom<typeof loads.$inferSelect>(),
        400: errorSchemas.validation,
      },
    },
    update: {
      method: 'PATCH' as const, // Using PATCH for partial updates
      path: '/api/loads/:id',
      input: insertLoadSchema.partial().extend({
        status: z.enum(["posted", "in_progress", "delivered", "cancelled"]).optional(),
        driverId: z.string().optional(),
      }),
      responses: {
        200: z.custom<typeof loads.$inferSelect>(),
        400: errorSchemas.validation,
        404: errorSchemas.notFound,
      },
    },
  },
};

export function buildUrl(path: string, params?: Record<string, string | number>): string {
  let url = path;
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (url.includes(`:${key}`)) {
        url = url.replace(`:${key}`, String(value));
      }
    });
  }
  return url;
}
