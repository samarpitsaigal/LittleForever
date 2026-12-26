import { Router } from 'express'
import { asyncHandler } from '../middleware/asyncHandler.js'
import { validateCreateGift, validateUpdateGift } from '../middleware/validateGift.js'
import { uploadPhotos } from '../middleware/upload.js'
import { unlockRateLimiter } from '../middleware/unlockRateLimiter.js'
import { requireAdmin } from '../middleware/adminAuth.js'
import * as birthdayController from '../controllers/birthdayController.js'

const router = Router()

// Step 04 helper: upload photos (max 5)
router.post('/upload', uploadPhotos, asyncHandler(birthdayController.uploadGiftPhotos))

// Public: gift lock info + unlock with the secret pass
router.get('/slug/:slug', asyncHandler(birthdayController.getGiftBySlug))
router.get('/share/:shareSlug', asyncHandler(birthdayController.getGiftByShareSlug))
router.post('/share/:shareSlug/unlock', unlockRateLimiter, asyncHandler(birthdayController.unlockGiftByShareSlug))
router.post('/:slug/unlock', unlockRateLimiter, asyncHandler(birthdayController.unlockGift))

// Create / list (full gift contents are admin-only; public links must unlock with the PIN)
router
  .route('/')
  .get(requireAdmin, asyncHandler(birthdayController.getAllGifts))
  .post(validateCreateGift, asyncHandler(birthdayController.createGift))

// Read / update / delete a single gift (admin-only)
router
  .route('/:id')
  .get(requireAdmin, asyncHandler(birthdayController.getGiftById))
  .patch(requireAdmin, validateUpdateGift, asyncHandler(birthdayController.updateGift))
  .delete(requireAdmin, asyncHandler(birthdayController.deleteGift))

export default router
