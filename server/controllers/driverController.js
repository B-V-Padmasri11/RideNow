
import User from '../models/User.js';
import Ride from '../models/Ride.js';
import h from '../utils/h.js';

// Check whether the logged-in user is a driver
const checkDriver = (req, res) => {
  if (req.user.role !== 'driver') {
    res.status(403).json({
      success: false,
      message: 'Driver access only'
    });
    return false;
  }

  return true;
};

// 1. Get driver profile
export const getDriverProfile = h(async (req, res) => {
  if (!checkDriver(req, res)) return;

  const driver = await User.findById(req.user._id)
    .select('-password');

  res.json({
    success: true,
    data: driver
  });
});

// 2. Update driver profile
export const updateDriverProfile = h(async (req, res) => {
  if (!checkDriver(req, res)) return;

  const { name, phone, vehicleNo, vehicleModel } = req.body;

  const updates = {};

  if (name !== undefined) updates.name = name.trim();
  if (phone !== undefined) updates.phone = phone.trim();
  if (vehicleNo !== undefined) updates.vehicleNo = vehicleNo.trim();
  if (vehicleModel !== undefined) updates.vehicleModel = vehicleModel.trim();

  if (Object.values(updates).some((value) => !value)) {
    return res.status(400).json({
      success: false,
      message: 'Profile fields cannot be empty'
    });
  }

  const driver = await User.findByIdAndUpdate(
    req.user._id,
    { $set: updates },
    { new: true, runValidators: true }
  ).select('-password');

  res.json({
    success: true,
    message: 'Driver profile updated',
    data: driver
  });
});

// 3. Change driver availability
export const updateAvailability = h(async (req, res) => {
  if (!checkDriver(req, res)) return;

  const { isOnline } = req.body;

  if (typeof isOnline !== 'boolean') {
    return res.status(400).json({
      success: false,
      message: 'isOnline must be true or false'
    });
  }

  const driver = await User.findById(req.user._id);

  if (!driver.approved) {
    return res.status(403).json({
      success: false,
      message: 'Your driver account is not approved yet'
    });
  }

  if (!isOnline) {
    const activeRide = await Ride.exists({
      driver: driver._id,
      status: { $in: ['accepted', 'started'] }
    });

    if (activeRide) {
      return res.status(400).json({
        success: false,
        message: 'Complete your active ride before going offline'
      });
    }
  }

  driver.isOnline = isOnline;
  await driver.save();

  res.json({
    success: true,
    message: isOnline ? 'You are now online' : 'You are now offline',
    data: {
      isOnline: driver.isOnline
    }
  });
});

// 4. Update driver's current location
export const updateDriverLocation = h(async (req, res) => {
  if (!checkDriver(req, res)) return;

  const lat = Number(req.body.lat);
  const lng = Number(req.body.lng);

  if (
    req.body.lat === undefined ||
    req.body.lng === undefined ||
    !Number.isFinite(lat) ||
    !Number.isFinite(lng) ||
    lat < -90 ||
    lat > 90 ||
    lng < -180 ||
    lng > 180
  ) {
    return res.status(400).json({
      success: false,
      message: 'Enter valid latitude and longitude'
    });
  }

  const driver = await User.findByIdAndUpdate(
    req.user._id,
    { lat, lng },
    { new: true }
  ).select('-password');

  res.json({
    success: true,
    message: 'Driver location updated',
    data: {
      lat: driver.lat,
      lng: driver.lng
    }
  });
});

// 5. Save driver's Firebase notification token
export const saveDriverFcmToken = h(async (req, res) => {
  if (!checkDriver(req, res)) return;

  const { token } = req.body;

  if (typeof token !== 'string' || !token.trim()) {
    return res.status(400).json({
      success: false,
      message: 'Valid notification token is required'
    });
  }

  const driver = await User.findByIdAndUpdate(
    req.user._id,
    {
      $addToSet: {
        fcmTokens: token.trim()
      }
    },
    { new: true }
  );

  if (!driver) {
    return res.status(404).json({
      success: false,
      message: 'Driver not found'
    });
  }

  res.json({
    success: true,
    message: 'Notification token saved successfully'
  });
});
