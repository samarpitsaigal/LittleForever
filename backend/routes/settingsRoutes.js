import { Router } from 'express'
import { asyncHandler } from '../middleware/asyncHandler.js'
import { getPublicSettings } from '../controllers/settingsController.js'

const router = Router()

router.get('/public', asyncHandler(getPublicSettings))

export default router
