import crypto from 'crypto';
import Log from '../models/Log.js';
import Incident from '../models/Incident.js';
import { sendResponse } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const buildFingerprint = (serviceId, level, message) =>
  crypto
    .createHash('sha256')
    .update(`${serviceId}:${level}:${message.slice(0, 120).toLowerCase()}`)
    .digest('hex')
    .slice(0, 16);

export const ingestLog = asyncHandler(async (req, res) => {
  const { level, message, metadata = {}, timestamp } = req.body;
  const service = req.service;
  const fingerprint = buildFingerprint(service._id, level, message);

  const log = await Log.create({
    service: service._id,
    owner: service.owner,
    level,
    message,
    metadata,
    fingerprint,
    timestamp: timestamp ? new Date(timestamp) : new Date(),
  });

  let incident = null;

  if (level === 'error' || level === 'fatal') {
    const severity = level === 'fatal' ? 'critical' : 'high';
    incident = await Incident.findOneAndUpdate(
      {
        service: service._id,
        fingerprint,
        status: { $in: ['open', 'acknowledged'] },
      },
      {
        $inc: { occurrences: 1 },
        $set: { lastSeenAt: log.timestamp, latestLog: log._id, severity },
        $setOnInsert: {
          owner: service.owner,
          title: message.slice(0, 200),
          status: 'open',
        },
      },
      { new: true, upsert: true }
    );
  }

  sendResponse(res, 201, {
    message: incident ? 'Log ingested and incident recorded' : 'Log ingested',
    data: { log, incident },
  });
});
