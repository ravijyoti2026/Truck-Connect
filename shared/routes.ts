import { z } from 'zod';
import { insertLoadSchema, insertProfileSchema, loads, profiles, documents, transactions } from './schema';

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
    updatePayment: {
      method: 'PATCH' as const,
      path: '/api/profiles/payment',
      input: z.object({
        paymentMethodId: z.string().optional(),
        bankAccountInfo: z.string().optional(),
      }),
      responses: {
        200: z.custom<typeof profiles.$inferSelect>(),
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
        role: z.enum(["shipper", "driver"]).optional(),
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
      method: 'PATCH' as const,
      path: '/api/loads/:id',
      input: insertLoadSchema.partial().extend({
        status: z.enum(["posted", "in_progress", "delivered", "cancelled"]).optional(),
        driverId: z.string().optional(),
        paymentStatus: z.enum(["unpaid", "paid", "disputed"]).optional(),
      }),
      responses: {
        200: z.custom<typeof loads.$inferSelect>(),
        400: errorSchemas.validation,
        404: errorSchemas.notFound,
      },
    },
  },
  documents: {
    list: {
      method: 'GET' as const,
      path: '/api/documents',
      responses: {
        200: z.array(z.custom<typeof documents.$inferSelect>()),
      },
    },
    create: {
      method: 'POST' as const,
      path: '/api/documents',
      input: z.object({
        userId: z.string(),
        type: z.enum(["license", "business_registration", "insurance"]),
        url: z.string(),
      }),
      responses: {
        201: z.custom<typeof documents.$inferSelect>(),
        400: errorSchemas.validation,
      },
    },
    delete: {
      method: 'DELETE' as const,
      path: '/api/documents/:id',
      responses: {
        204: z.void(),
        404: errorSchemas.notFound,
      },
    },
  },
  transactions: {
    list: {
      method: 'GET' as const,
      path: '/api/transactions',
      responses: {
        200: z.array(z.custom<typeof transactions.$inferSelect>()),
      },
    },
    create: {
      method: 'POST' as const,
      path: '/api/transactions',
      input: z.object({
        loadId: z.number(),
        amount: z.string(),
        type: z.enum(["payment", "payout"]),
      }),
      responses: {
        201: z.custom<typeof transactions.$inferSelect>(),
        400: errorSchemas.validation,
      },
    },
  },
  platform: {
    stats: {
      method: 'GET' as const,
      path: '/api/platform/stats',
      responses: {
        200: z.object({
          totalTransactions: z.number(),
          totalVolume: z.number(),
          totalCommission: z.number(),
          transactions: z.array(z.custom<typeof transactions.$inferSelect>()),
        }),
      },
    },
  },
} as const;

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
