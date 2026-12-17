import { apiLimiter, authLimiter, ingestLimiter } from './middleware/rateLimiter.js';
import analyticsRoutes from './routes/analytics.routes.js';
import ingestRoutes from './routes/ingest.routes.js';
import logRoutes from './routes/log.routes.js';
import incidentRoutes from './routes/incident.routes.js';
import serviceRoutes from './routes/service.routes.js';
import authRoutes from './routes/auth.routes.js';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import { env } from './config/env.js';
import { sendResponse } from './utils/ApiResponse.js';
import { notFoundHandler, errorHandler } from './middleware/errorHandler.js';

const app = express();

app.use(helmet());
app.use(cors({ origin: env.clientUrl, credentials: true }));
app.use(express.json({ limit: '1mb' }));

if (env.nodeEnv !== 'test') {
  app.use(morgan('dev'));
}

app.get('/api/health', (_req, res) => {
  sendResponse(res, 200, {
    message: 'TraceOps API is running',
    data: { status: 'ok', timestamp: new Date().toISOString() },
  });
});

app.use('/api', apiLimiter);
app.use('/api/auth', authLimiter, authRoutes);
app.use('/api/services', serviceRoutes);
app.use('/api/ingest', ingestLimiter, ingestRoutes);
app.use('/api/logs', logRoutes);
app.use('/api/incidents', incidentRoutes);
app.use('/api/analytics', analyticsRoutes);
app.use(notFoundHandler);
app.use(errorHandler);

export default app;
