
import Ride from '../models/Ride.js';
import User from '../models/User.js';
import h from '../utils/h.js';
import { sendRideNotification } from '../utils/sendRideNotification.js';

// Base fare and per kilometre fare
const rates = {
  bike: [20, 8],
  auto: [30, 14],
  cab: [50, 20]
};

const activeStatuses = ['requested', 'accepted', 'started'];
const NOTIFICATION_RADIUS_KM = 10;

const fail = (res, message, statusCode = 400) =>
  res.status(statusCode).json({
    success: false,
    message
  });

const fareFor = (type, km) =>
  Math.round(rates[type][0] + rates[type][1] * km);

const isValidCoordinate = (value) =>
  value !== undefined &&
  value !== null &&
  value !== '' &&
  Number.isFinite(Number(value));

const isValidCoordinateRange = (lat, lng) =>
  isValidCoordinate(lat) &&
  isValidCoordinate(lng) &&
  Number(lat) >= -90 &&
  Number(lat) <= 90 &&
  Number(lng) >= -180 &&
  Number(lng) <= 180;

// Calculate distance between GPS coordinates
const distanceBetween = (lat1, lng1, lat2, lng2) => {
  const toRadians = (value) => (value * Math.PI) / 180;
  const earthRadius = 6371;

  const dLat = toRadians(lat2 - lat1);
  const dLng = toRadians(lng2 - lng1);

  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRadians(lat1)) *
      Math.cos(toRadians(lat2)) *
      Math.sin(dLng / 2) ** 2;

  return (
    earthRadius *
    2 *
    Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
  );
};

// Find nearby eligible drivers
const findNearbyDrivers = async (ride) => {
  if (
    !isValidCoordinateRange(
      ride.pickupLat,
      ride.pickupLng
    )
  ) {
    console.log('Pickup coordinates unavailable.');
    return [];
  }

  const drivers = await User.find({
    role: 'driver',
    approved: true,
    rejected: { $ne: true },
    blocked: { $ne: true },
    isOnline: true,
    vehicleType: ride.vehicleType,
    lat: { $exists: true, $ne: null },
    lng: { $exists: true, $ne: null },
    fcmTokens: { $exists: true, $ne: [] }
  });

  return drivers.filter((driver) => {
    if (
      !isValidCoordinateRange(driver.lat, driver.lng)
    ) {
      return false;
    }

    const distance = distanceBetween(
      Number(ride.pickupLat),
      Number(ride.pickupLng),
      Number(driver.lat),
      Number(driver.lng)
    );

    return distance <= NOTIFICATION_RADIUS_KM;
  });
};

// Calculate road distance and duration using OSRM
const getRouteDetails = async (body) => {
  const values = [
    body.pickupLat,
    body.pickupLng,
    body.dropLat,
    body.dropLng
  ];

  const hasAnyCoordinates = values.some(isValidCoordinate);
  const hasAllCoordinates = values.every(isValidCoordinate);

  if (!hasAnyCoordinates) {
    return {
      km: Number(body.km),
      durationSeconds: null,
      routeSource: 'manual'
    };
  }

  if (!hasAllCoordinates) {
    throw new Error(
      'Please select both pickup and drop locations on the map.'
    );
  }

  const pickupLat = Number(body.pickupLat);
  const pickupLng = Number(body.pickupLng);
  const dropLat = Number(body.dropLat);
  const dropLng = Number(body.dropLng);

  if (
    !isValidCoordinateRange(pickupLat, pickupLng) ||
    !isValidCoordinateRange(dropLat, dropLng)
  ) {
    throw new Error('Invalid pickup or drop coordinates.');
  }

  const url =
    `https://router.project-osrm.org/route/v1/driving/` +
    `${pickupLng},${pickupLat};${dropLng},${dropLat}` +
    '?overview=false';

  const response = await fetch(url);

  if (!response.ok) {
    throw new Error(
      'Road distance service is unavailable. Please try again.'
    );
  }

  const result = await response.json();

  if (
    result.code !== 'Ok' ||
    !result.routes ||
    !result.routes.length
  ) {
    throw new Error(
      'No road route found between these locations.'
    );
  }

  const route = result.routes[0];

  return {
    km: Math.round((route.distance / 1000) * 10) / 10,
    durationSeconds: Math.round(route.duration),
    routeSource: 'road'
  };
};

// 1. Fare estimation
export const estimateFare = h(async (req, res) => {
  let route;

  try {
    route = await getRouteDetails(req.body);
  } catch (error) {
    return fail(res, error.message, 503);
  }

  const { km, durationSeconds, routeSource } = route;

  if (!(Number.isFinite(km) && km > 0 && km <= 500)) {
    return fail(res, 'Enter a valid distance');
  }

  const fares = {};

  Object.keys(rates).forEach((type) => {
    fares[type] = fareFor(type, km);
  });

  res.json({
    success: true,
    data: {
      km,
      fares,
      durationSeconds,
      durationMinutes:
        durationSeconds !== null
          ? Math.ceil(durationSeconds / 60)
          : null,
      routeSource
    }
  });
});

// 2. Book a ride and notify nearby drivers
export const bookRide = h(async (req, res) => {
  const { pickup, drop, vehicleType } = req.body;

  if (
    !pickup?.trim() ||
    !drop?.trim() ||
    !rates[vehicleType]
  ) {
    return fail(res, 'Enter valid ride details');
  }

  let route;

  try {
    route = await getRouteDetails(req.body);
  } catch (error) {
    return fail(res, error.message, 503);
  }

  const { km } = route;

  if (!(Number.isFinite(km) && km > 0 && km <= 500)) {
    return fail(res, 'Enter a valid distance');
  }

  const existingRide = await Ride.exists({
    rider: req.user._id,
    status: { $in: activeStatuses }
  });

  if (existingRide) {
    return fail(res, 'You already have an active ride');
  }

  const rideData = {
    rider: req.user._id,
    pickup: pickup.trim(),
    drop: drop.trim(),
    km,
    vehicleType,
    fare: fareFor(vehicleType, km)
  };

  if (isValidCoordinate(req.body.pickupLat)) {
    rideData.pickupLat = Number(req.body.pickupLat);
  }

  if (isValidCoordinate(req.body.pickupLng)) {
    rideData.pickupLng = Number(req.body.pickupLng);
  }

  if (isValidCoordinate(req.body.dropLat)) {
    rideData.dropLat = Number(req.body.dropLat);
  }

  if (isValidCoordinate(req.body.dropLng)) {
    rideData.dropLng = Number(req.body.dropLng);
  }

  const ride = await Ride.create(rideData);

  try {
    const nearbyDrivers = await findNearbyDrivers(ride);

    if (nearbyDrivers.length > 0) {
      ride.notifiedDrivers = nearbyDrivers.map(
        (driver) => driver._id
      );

      await ride.save();

      await sendRideNotification(
        nearbyDrivers,
        ride,
        'New Ride Request',
        `New ${ride.vehicleType} ride: ${ride.pickup} to ${ride.drop}`,
        'new_ride'
      );

      console.log(
        `New ride notification processed for ${nearbyDrivers.length} drivers.`
      );
    }
  } catch (error) {
    console.error(
      'New ride notification error:',
      error.message
    );
  }

  res.status(201).json({
    success: true,
    data: ride
  });
});

// 3. List rides with protected contact details
export const listRides = h(async (req, res) => {
  const user = req.user;

  const conditions = [
    { rider: user._id },
    { driver: user._id }
  ];

  if (
    user.role === 'driver' &&
    user.approved &&
    user.isOnline
  ) {
    conditions.push({
      status: 'requested',
      vehicleType: user.vehicleType,
      rider: { $ne: user._id }
    });
  }

  const rides = await Ride.find({
    $or: conditions
  })
    .sort('-createdAt')
    .populate('rider', 'name phone')
    .populate(
      'driver',
      'name phone vehicleNo vehicleModel ratingAvg lat lng'
    );

  const safeRides = rides.map((ride) => {
    const rideData = ride.toObject();

    const isAssignedDriver =
      user.role === 'driver' &&
      rideData.driver &&
      String(rideData.driver._id) === String(user._id);

    const isRideOwner =
      user.role === 'rider' &&
      rideData.rider &&
      String(rideData.rider._id) === String(user._id);

    const contactDetailsAvailable = [
      'accepted',
      'started',
      'completed'
    ].includes(rideData.status);

    // Hide rider phone number from unassigned drivers
    if (
      user.role === 'driver' &&
      !isAssignedDriver &&
      rideData.rider
    ) {
      rideData.rider.phone = '';
    }

    // Hide driver details from other users and before acceptance
    if (
      !isRideOwner ||
      !contactDetailsAvailable
    ) {
      rideData.driver = null;
    }

    return rideData;
  });

  res.json({
    success: true,
    data: safeRides
  });
});

// 4. Update ride status and cancellation
export const updateRide = h(async (req, res) => {
  const { status, reason } = req.body;
  const user = req.user;

  let filter;
  let change = { status };

  if (
    status === 'accepted' &&
    user.role === 'driver' &&
    user.approved
  ) {
    if (!user.isOnline) {
      return fail(res, 'Go online first');
    }

    const currentRide = await Ride.exists({
      driver: user._id,
      status: { $in: ['accepted', 'started'] }
    });

    if (currentRide) {
      return fail(res, 'Finish your current ride first');
    }

    filter = {
      status: 'requested',
      vehicleType: user.vehicleType,
      rider: { $ne: user._id }
    };

    change.driver = user._id;
  } else if (
    status === 'started' &&
    user.role === 'driver'
  ) {
    filter = {
      status: 'accepted',
      driver: user._id
    };
  } else if (
    status === 'completed' &&
    user.role === 'driver'
  ) {
    filter = {
      status: 'started',
      driver: user._id
    };
  } else if (
    status === 'cancelled' &&
    user.role === 'driver'
  ) {
    filter = {
      status: 'accepted',
      driver: user._id
    };

    change = {
      status: 'requested',
      driver: null
    };
  } else if (
    status === 'cancelled' &&
    user.role === 'rider'
  ) {
    filter = {
      status: { $in: ['requested', 'accepted'] },
      rider: user._id
    };

    change = {
      status: 'cancelled',
      cancelledBy: 'rider',
      cancelReason: reason || 'No reason given'
    };
  } else {
    return fail(res, 'Action not allowed');
  }

  const ride = await Ride.findOneAndUpdate(
    {
      _id: req.params.id,
      ...filter
    },
    change,
    { new: true, runValidators: true }
  );

  if (!ride) {
    return fail(res, 'Ride is no longer available');
  }

  // Notify drivers when rider cancels
  if (
    status === 'cancelled' &&
    user.role === 'rider'
  ) {
    try {
      let driversToNotify = [];

      if (ride.driver) {
        const assignedDriver = await User.findById(
          ride.driver
        );

        if (assignedDriver) {
          driversToNotify = [assignedDriver];
        }
      } else if (ride.notifiedDrivers?.length) {
        driversToNotify = await User.find({
          _id: { $in: ride.notifiedDrivers }
        });
      }

      if (driversToNotify.length > 0) {
        await sendRideNotification(
          driversToNotify,
          ride,
          'Ride Cancelled',
          `The rider cancelled the ride from ${ride.pickup}.`,
          'ride_cancelled'
        );
      }
    } catch (error) {
      console.error(
        'Cancellation notification error:',
        error.message
      );
    }
  }

  res.json({
    success: true,
    data: ride
  });
});

// 5. Payment management
export const payRide = h(async (req, res) => {
  const { method } = req.body;

  if (!['cash', 'upi', 'card'].includes(method)) {
    return fail(res, 'Choose a valid payment method');
  }

  const ride = await Ride.findOneAndUpdate(
    {
      _id: req.params.id,
      rider: req.user._id,
      status: 'completed',
      paymentStatus: 'pending'
    },
    {
      paymentMethod: method,
      paymentStatus: 'paid'
    },
    { new: true, runValidators: true }
  );

  if (!ride) {
    return fail(res, 'Payment not possible for this ride');
  }

  res.json({
    success: true,
    data: ride
  });
});

// 6. Ratings and reviews
export const rateRide = h(async (req, res) => {
  const rating = Number(req.body.rating);

  if (
    !Number.isInteger(rating) ||
    rating < 1 ||
    rating > 5
  ) {
    return fail(res, 'Rating must be between 1 and 5');
  }

  const ride = await Ride.findOneAndUpdate(
    {
      _id: req.params.id,
      rider: req.user._id,
      status: 'completed',
      rating: { $exists: false }
    },
    {
      rating,
      review: req.body.review || ''
    },
    {
      new: true,
      runValidators: true
    }
  );

  if (!ride) {
    return fail(res, 'You cannot rate this ride');
  }

  if (ride.driver) {
    await User.findByIdAndUpdate(ride.driver, [
      {
        $set: {
          ratingAvg: {
            $round: [
              {
                $divide: [
                  {
                    $add: [
                      {
                        $multiply: [
                          '$ratingAvg',
                          '$ratingCount'
                        ]
                      },
                      rating
                    ]
                  },
                  { $add: ['$ratingCount', 1] }
                ]
              },
              1
            ]
          },
          ratingCount: {
            $add: ['$ratingCount', 1]
          }
        }
      }
    ]);
  }

  res.json({
    success: true,
    data: ride
  });
});
