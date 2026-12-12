import { Router } from 'express'
import { asyncHandler } from '../middleware/asyncHandler.js'
import { validateCreateGift, validateUpdateGift } from '../middleware/validateGift.js'
import { uploadPhotos } from '../middleware/upload.js'
import { unlockRateLimiter } from '../middleware/unlockRateLimiter.js'
import * as birthdayController from '../controllers/birthdayController.js'

const router = Router()

// Step 04 helper: upload photos (max 5)
router.post('/upload', uploadPhotos, asyncHandler(birthdayController.uploadGiftPhotos))

// Public: gift lock info + unlock with the secret pass
router.get('/slug/:slug', asyncHandler(birthdayController.getGiftBySlug))
router.post('/:slug/unlock', unlockRateLimiter, asyncHandler(birthdayController.unlockGift))

// Create / list
router
  .route('/')
  .get(asyncHandler(birthdayController.getAllGifts))
  .post(validateCreateGift, asyncHandler(birthdayController.createGift))

// Read / update / delete a single gift
router
  .route('/:id')
  .get(asyncHandler(birthdayController.getGiftById))
  .patch(validateUpdateGift, asyncHandler(birthdayController.updateGift))
  .delete(asyncHandler(birthdayController.deleteGift))

export default router
