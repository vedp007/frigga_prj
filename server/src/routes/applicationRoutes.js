import { Router } from 'express';
import {
  listApplications,
  getApplication,
  createApplication,
  updateApplication,
  deleteApplication,
  getStats,
} from '../controllers/applicationController.js';
import requireAuth from '../middleware/auth.js';
import validate from '../middleware/validate.js';
import {
  createApplicationSchema,
  updateApplicationSchema,
  listQuerySchema,
} from '../validators/schemas.js';

const router = Router();

router.use(requireAuth);

// /stats must be declared before /:id so it isn't treated as an id.
router.get('/stats', getStats);

router
  .route('/')
  .get(validate(listQuerySchema, 'query'), listApplications)
  .post(validate(createApplicationSchema), createApplication);

router
  .route('/:id')
  .get(getApplication)
  .patch(validate(updateApplicationSchema), updateApplication)
  .delete(deleteApplication);

export default router;
