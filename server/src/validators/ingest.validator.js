import { z } from 'zod';

export const ingestLogSchema = z.object({
  level: z.enum(['debug', 'info', 'warn', 'error', 'fatal']).default('info'),
  message: z.string().trim().min(1, 'Log message is required').max(2000),
  metadata: z.record(z.string(), z.any()).optional(),
  timestamp: z.string().datetime().optional(),
});

export const updateIncidentSchema = z.object({
  status: z.enum(['open', 'acknowledged', 'resolved']),
});
