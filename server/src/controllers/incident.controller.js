import Incident from '../models/Incident.js';
import { ApiError } from '../utils/ApiError.js';
import { sendResponse } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const listIncidents = asyncHandler(async (req, res) => {
  const { serviceId, status } = req.query;
  const filter = { owner: req.user._id };

  if (serviceId) filter.service = serviceId;
  if (status) filter.status = status;

  const incidents = await Incident.find(filter)
    .sort({ lastSeenAt: -1 })
    .populate('service', 'name slug environment');

  sendResponse(res, 200, {
    message: 'Incidents retrieved',
    data: { incidents },
  });
});

export const updateIncidentStatus = asyncHandler(async (req, res) => {
  const { status } = req.body;
  const updates = {
    status,
    resolvedAt: status === 'resolved' ? new Date() : null,
  };

  const incident = await Incident.findOneAndUpdate(
    { _id: req.params.id, owner: req.user._id },
    updates,
    { new: true, runValidators: true }
  );

  if (!incident) {
    throw new ApiError(404, 'Incident not found.');
  }

  sendResponse(res, 200, {
    message: 'Incident status updated',
    data: { incident },
  });
});
