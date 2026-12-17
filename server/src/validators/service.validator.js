import { z } from 'zod';

export const createServiceSchema = z.object({
  name: z.string().trim().min(2, 'Service name must be at least 2 characters').max(80),
  environment: z.enum(['production', 'staging', 'development']).optional(),
  description: z.string().trim().max(300).optional(),
});

export const updateServiceSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  environment: z.enum(['production', 'staging', 'development']).optional(),
  description: z.string().trim().max(300).optional(),
  status: z.enum(['active', 'paused']).optional(),
});
