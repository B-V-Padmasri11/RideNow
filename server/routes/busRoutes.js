import express from 'express';
import { listBuses, addBus, bookSeat } from '../controllers/busController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

router.use(protect);

router.route('/').get(listBuses).post(addBus);
router.post('/:id/book', bookSeat);

export default router;