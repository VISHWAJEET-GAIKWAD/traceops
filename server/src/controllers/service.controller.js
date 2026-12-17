import Service from '../models/Service.js';
import { ApiError } from '../utils/ApiError.js';
import { sendResponse } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { generateApiKey } from '../utils/apiKey.js';

const toSlug = (name) =>
  name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

export const createService = asyncHandler(async (req, res) => {
  const { name, environment = 'production', description = '' } = req.body;
  const slug = toSlug(name);

  if (!slug) {
    throw new ApiError(400, 'Service name must contain alphanumeric characters.');
  }

  const existing = await Service.findOne({ owner: req.user._id, slug });
  if (existing) {
    throw new ApiError(409, `You already have a service named "${name}".`);
  }

  const { raw, hash, prefix } = generateApiKey();

  const service = await Service.create({
    name,
    slug,
    environment,
    description,
    owner: req.user._id,
    apiKeyHash: hash,
    apiKeyPrefix: prefix,
  });

  sendResponse(res, 201, {
    message: 'Service created. Save this API key now—it will not be shown again.',
    data: {
      service: {
        id: service._id,
        name: service.name,
        slug: service.slug,
        environment: service.environment,
        description: service.description,
        status: service.status,
        apiKeyPrefix: service.apiKeyPrefix,
        createdAt: service.createdAt,
      },
      apiKey: raw,
    },
  });
});

export const listServices = asyncHandler(async (req, res) => {
  const services = await Service.find({ owner: req.user._id }).sort({ createdAt: -1 });

  sendResponse(res, 200, {
    message: 'Services retrieved',
    data: { services },
  });
});

export const getService = asyncHandler(async (req, res) => {
  const service = await Service.findOne({ _id: req.params.id, owner: req.user._id });
  if (!service) {
    throw new ApiError(404, 'Service not found.');
  }

  sendResponse(res, 200, {
    message: 'Service retrieved',
    data: { service },
  });
});

export const updateService = asyncHandler(async (req, res) => {
  const updates = { ...req.body };
  if (updates.name) {
    updates.slug = toSlug(updates.name);
  }

  const service = await Service.findOneAndUpdate(
    { _id: req.params.id, owner: req.user._id },
    updates,
    { new: true, runValidators: true }
  );

  if (!service) {
    throw new ApiError(404, 'Service not found.');
  }

  sendResponse(res, 200, {
    message: 'Service updated',
    data: { service },
  });
});

export const rotateApiKey = asyncHandler(async (req, res) => {
  const { raw, hash, prefix } = generateApiKey();

  const service = await Service.findOneAndUpdate(
    { _id: req.params.id, owner: req.user._id },
    { apiKeyHash: hash, apiKeyPrefix: prefix },
    { new: true }
  );

  if (!service) {
    throw new ApiError(404, 'Service not found.');
  }

  sendResponse(res, 200, {
    message: 'API key rotated. Save the new key now—it will not be shown again.',
    data: {
      serviceId: service._id,
      apiKeyPrefix: service.apiKeyPrefix,
      apiKey: raw,
    },
  });
});

export const deleteService = asyncHandler(async (req, res) => {
  const service = await Service.findOneAndDelete({ _id: req.params.id, owner: req.user._id });
  if (!service) {
    throw new ApiError(404, 'Service not found.');
  }

  sendResponse(res, 200, {
    message: 'Service deleted',
    data: { id: service._id },
  });
});
