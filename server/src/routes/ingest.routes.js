import { Router } from 'express';
import { ingestLog } from '../controllers/ingest.controller.js';
import { requireApiKey } from '../middleware/apiKeyAuth.js';
import { validate } from '../middleware/validate.js';
import { ingestLogSchema } from '../validators/ingest.validator.js';

const router = Router();

router.post('/', requireApiKey, validate(ingestLogSchema), ingestLog);

export default router;
