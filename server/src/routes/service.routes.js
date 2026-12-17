import { Router } from 'express';
import {
  createService,
  listServices,
  getService,
  updateService,
  rotateApiKey,
  deleteService,
} from '../controllers/service.controller.js';
import { protect } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { createServiceSchema, updateServiceSchema } from '../validators/service.validator.js';

const router = Router();

router.use(protect);

router.post('/', validate(createServiceSchema), createService);
router.get('/', listServices);
router.get('/:id', getService);
router.patch('/:id', validate(updateServiceSchema), updateService);
router.post('/:id/rotate-key', rotateApiKey);
router.delete('/:id', deleteService);

export default router;
