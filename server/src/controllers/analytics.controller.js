import Service from '../models/Service.js';
import Log from '../models/Log.js';
import Incident from '../models/Incident.js';
import { sendResponse } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const getOverview = asyncHandler(async (req, res) => {
  const ownerId = req.user._id;
  const since24h = new Date(Date.now() - 24 * 60 * 60 * 1000);

  const [totalServices, logsByLevel, incidentsByStatus, topNoisyServices, recentErrors24h] =
    await Promise.all([
      Service.countDocuments({ owner: ownerId }),
      Log.aggregate([
        { $match: { owner: ownerId } },
        { $group: { _id: '$level', count: { $sum: 1 } } },
      ]),
      Incident.aggregate([
        { $match: { owner: ownerId } },
        { $group: { _id: '$status', count: { $sum: 1 } } },
      ]),
      Incident.aggregate([
        { $match: { owner: ownerId, status: { $in: ['open', 'acknowledged'] } } },
        {
          $group: {
            _id: '$service',
            openIncidents: { $sum: 1 },
            totalOccurrences: { $sum: '$occurrences' },
          },
        },
        { $sort: { totalOccurrences: -1 } },
        { $limit: 5 },
        {
          $lookup: {
            from: 'services',
            localField: '_id',
            foreignField: '_id',
            as: 'service',
          },
        },
        { $unwind: '$service' },
        {
          $project: {
            _id: 0,
            serviceId: '$_id',
            name: '$service.name',
            slug: '$service.slug',
            environment: '$service.environment',
            openIncidents: 1,
            totalOccurrences: 1,
          },
        },
      ]),
      Log.countDocuments({
        owner: ownerId,
        level: { $in: ['error', 'fatal'] },
        createdAt: { $gte: since24h },
      }),
    ]);

  const logCounts = { debug: 0, info: 0, warn: 0, error: 0, fatal: 0 };
  for (const row of logsByLevel) {
    logCounts[row._id] = row.count;
  }

  const incidentCounts = { open: 0, acknowledged: 0, resolved: 0 };
  for (const row of incidentsByStatus) {
    incidentCounts[row._id] = row.count;
  }

  const totalLogs = Object.values(logCounts).reduce((sum, n) => sum + n, 0);

  sendResponse(res, 200, {
    message: 'Analytics overview retrieved',
    data: {
      totalServices,
      totalLogs,
      recentErrors24h,
      logCounts,
      incidentCounts,
      topNoisyServices,
    },
  });
});
