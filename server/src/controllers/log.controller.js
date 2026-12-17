import Log from '../models/Log.js';
import { sendResponse } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const listLogs = asyncHandler(async (req, res) => {
  const { serviceId, level, limit = '50' } = req.query;
  const filter = { owner: req.user._id };

  if (serviceId) filter.service = serviceId;
  if (level) filter.level = level;

  const parsedLimit = Math.min(Math.max(parseInt(limit, 10) || 50, 1), 200);

  const logs = await Log.find(filter)
    .sort({ createdAt: -1 })
    .limit(parsedLimit)
    .populate('service', 'name slug environment');

  sendResponse(res, 200, {
    message: 'Logs retrieved',
    data: { logs },
  });
});
