
import express from 'express';

import {
  estimateFare,
  bookRide,
  listRides,
  updateRide,
  payRide,
  rateRide
} from '../controllers/rideController.js';

import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

router.use(protect);

router.post('/estimate', estimateFare);

router.route('/')
  .get(listRides)
  .post(bookRide);

router.patch('/:id', updateRide);

router.post('/:id/pay', payRide);

router.post('/:id/rate', rateRide);

export default router;
