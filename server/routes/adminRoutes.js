
import express from 'express';
import User from '../models/User.js';
import Ride from '../models/Ride.js';
import h from '../utils/h.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

router.use(protect);

// 1. Driver registration application
router.post('/apply-driver', h(async (req, res) => {
  const { phone, licenceNo, vehicleType, vehicleNo, vehicleModel } = req.body;

  if (
    req.user.role !== 'rider' ||
    !phone?.trim() ||
    !licenceNo?.trim() ||
    !vehicleNo?.trim() ||
    !['bike', 'auto', 'cab'].includes(vehicleType)
  ) {
    return res.status(400).json({
      success: false,
      message: 'Enter valid driver registration details'
    });
  }

  const driver = await User.findByIdAndUpdate(
    req.user._id,
    {
      role: 'driver',
      phone: phone.trim(),
      licenceNo: licenceNo.trim(),
      vehicleType,
      vehicleNo: vehicleNo.trim(),
      vehicleModel: vehicleModel?.trim() || '',
      approved: false,
      rejected: false,
      isOnline: false
    },
    { new: true, runValidators: true }
  ).select('-password');

  res.status(200).json({
    success: true,
    message: 'Driver application submitted. Waiting for admin approval.',
    data: driver
  });
}));

// Admin-only access
router.use((req, res, next) => {
  if (req.user.role !== 'admin') {
    return res.status(403).json({
      success: false,
      message: 'Admin access only'
    });
  }

  next();
});

// 2. Get all users
router.get('/users', h(async (req, res) => {
  const users = await User.find()
    .select('-password')
    .sort('-createdAt');

  res.json({
    success: true,
    data: users
  });
}));

// 3. Get all driver applications and profiles
router.get('/drivers', h(async (req, res) => {
  const drivers = await User.find({ role: 'driver' })
    .select('-password')
    .sort('-createdAt');

  res.json({
    success: true,
    data: drivers
  });
}));

// 4. Approve or reject a driver
router.patch('/drivers/:id/decision', h(async (req, res) => {
  const { decision } = req.body;

  if (!['approve', 'reject'].includes(decision)) {
    return res.status(400).json({
      success: false,
      message: 'Decision must be approve or reject'
    });
  }

  const updates = decision === 'approve'
    ? { approved: true, rejected: false }
    : { approved: false, rejected: true, isOnline: false };

  const driver = await User.findOneAndUpdate(
    { _id: req.params.id, role: 'driver' },
    { $set: updates },
    { new: true, runValidators: true }
  ).select('-password');

  if (!driver) {
    return res.status(404).json({
      success: false,
      message: 'Driver not found'
    });
  }

  res.json({
    success: true,
    message: `Driver ${decision}d successfully`,
    data: driver
  });
}));

// 5. Block or unblock a user
router.patch('/users/:id/block', h(async (req, res) => {
  const { blocked } = req.body;

  if (typeof blocked !== 'boolean') {
    return res.status(400).json({
      success: false,
      message: 'blocked must be true or false'
    });
  }

  if (req.params.id === req.user._id.toString()) {
    return res.status(400).json({
      success: false,
      message: 'Admin cannot block their own account'
    });
  }

  const user = await User.findByIdAndUpdate(
    req.params.id,
    {
      blocked,
      ...(blocked ? { isOnline: false } : {})
    },
    { new: true }
  ).select('-password');

  if (!user) {
    return res.status(404).json({
      success: false,
      message: 'User not found'
    });
  }

  res.json({
    success: true,
    message: blocked ? 'User blocked' : 'User unblocked',
    data: user
  });
}));

// 6. Get all rides
router.get('/rides', h(async (req, res) => {
  const rides = await Ride.find()
    .populate('rider', 'name email phone')
    .populate('driver', 'name email phone vehicleNo')
    .sort('-createdAt');

  res.json({
    success: true,
    data: rides
  });
}));

// 7. Admin cancellation of an active ride
router.patch('/rides/:id/cancel', h(async (req, res) => {
  const ride = await Ride.findOneAndUpdate(
    {
      _id: req.params.id,
      status: { $in: ['requested', 'accepted', 'started'] }
    },
    {
      status: 'cancelled',
      cancelledBy: 'admin',
      cancelReason: req.body.reason || 'Cancelled by admin'
    },
    { new: true, runValidators: true }
  );

  if (!ride) {
    return res.status(404).json({
      success: false,
      message: 'Active ride not found'
    });
  }

  res.json({
    success: true,
    message: 'Ride cancelled by admin',
    data: ride
  });
}));

export default router;
