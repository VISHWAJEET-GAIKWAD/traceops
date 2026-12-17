import { Router } from 'express';
import { listLogs } from '../controllers/log.controller.js';
import { protect } from '../middleware/auth.js';

const router = Router();

router.use(protect);
router.get('/', listLogs);

export default router;
