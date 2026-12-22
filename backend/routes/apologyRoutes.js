import { Router } from 'express'
import { asyncHandler } from '../middleware/asyncHandler.js'
import { validateCreateApology, validateUpdateApology } from '../middleware/validateApology.js'
import { uploadApologyPhotos } from '../middleware/upload.js'
import { unlockRateLimiter } from '../middleware/unlockRateLimiter.js'
import * as apologyController from '../controllers/apologyController.js'

const router = Router()

// Upload helper
router.post('/upload', uploadApologyPhotos, asyncHandler(apologyController.uploadApologyPhotos))

// Public: info + unlock
router.get('/slug/:slug', asyncHandler(apologyController.getApologyBySlug))
router.post('/:slug/unlock', unlockRateLimiter, asyncHandler(apologyController.unlockApology))

// Create / list
router
  .route('/')
  .get(asyncHandler(apologyController.getAllApologies))
  .post(validateCreateApology, asyncHandler(apologyController.createApology))

// Read / update / delete
router
  .route('/:id')
  .get(asyncHandler(apologyController.getApologyById))
  .patch(validateUpdateApology, asyncHandler(apologyController.updateApology))
  .delete(asyncHandler(apologyController.deleteApology))

export default router
