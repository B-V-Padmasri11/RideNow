
import express from 'express';

import {
  getDriverProfile,
  updateDriverProfile,
  updateAvailability,
  updateDriverLocation,
  saveDriverFcmToken
} from '../controllers/driverController.js';

import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

router.use(protect);

router.get('/profile', getDriverProfile);
router.put('/profile', updateDriverProfile);

router.patch('/availability', updateAvailability);
router.patch('/location', updateDriverLocation);

// Save Firebase notification token
router.post('/fcm-token', saveDriverFcmToken);

export default router;
