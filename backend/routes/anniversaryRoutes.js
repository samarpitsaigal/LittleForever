import { Router } from 'express'
import { asyncHandler } from '../middleware/asyncHandler.js'
import { validateCreateAnniversary, validateUpdateAnniversary } from '../middleware/validateAnniversary.js'
import { uploadAnniversaryPhotos, uploadVoiceNote } from '../middleware/upload.js'
import { unlockRateLimiter } from '../middleware/unlockRateLimiter.js'
import * as anniversaryController from '../controllers/anniversaryController.js'

const router = Router()

// Upload helpers
router.post('/upload', uploadAnniversaryPhotos, asyncHandler(anniversaryController.uploadAnniversaryPhotos))
router.post('/upload-voice', uploadVoiceNote, asyncHandler(anniversaryController.uploadAnniversaryVoice))

// Public: info + unlock
router.get('/slug/:slug', asyncHandler(anniversaryController.getAnniversaryBySlug))
router.post('/:slug/unlock', unlockRateLimiter, asyncHandler(anniversaryController.unlockAnniversary))

// Create / list
router
  .route('/')
  .get(asyncHandler(anniversaryController.getAllAnniversaries))
  .post(validateCreateAnniversary, asyncHandler(anniversaryController.createAnniversary))

// Read / update / delete
router
  .route('/:id')
  .get(asyncHandler(anniversaryController.getAnniversaryById))
  .patch(validateUpdateAnniversary, asyncHandler(anniversaryController.updateAnniversary))
  .delete(asyncHandler(anniversaryController.deleteAnniversary))

export default router
