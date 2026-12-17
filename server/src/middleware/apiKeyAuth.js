import Service from '../models/Service.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { hashApiKey } from '../utils/apiKey.js';

export const requireApiKey = asyncHandler(async (req, _res, next) => {
  const rawKey = req.headers['x-api-key'];

  if (!rawKey || typeof rawKey !== 'string') {
    throw new ApiError(401, 'Missing x-api-key header.');
  }

  const keyHash = hashApiKey(rawKey.trim());
  const service = await Service.findOne({ apiKeyHash: keyHash });

  if (!service) {
    throw new ApiError(401, 'Invalid API key.');
  }

  if (service.status === 'paused') {
    throw new ApiError(403, 'Service ingestion is currently paused.');
  }

  req.service = service;
  next();
});
