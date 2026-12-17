import { Router } from 'express';
import { listIncidents, updateIncidentStatus } from '../controllers/incident.controller.js';
import { protect } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { updateIncidentSchema } from '../validators/ingest.validator.js';

const router = Router();

router.use(protect);
router.get('/', listIncidents);
router.patch('/:id', validate(updateIncidentSchema), updateIncidentStatus);

export default router;
