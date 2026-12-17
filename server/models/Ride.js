
import mongoose from 'mongoose';

const userRef = {
  type: mongoose.Schema.Types.ObjectId,
  ref: 'User'
};

const rideSchema = new mongoose.Schema(
  {
    rider: userRef,
    driver: userRef,

    // Pickup and drop locations
    pickup: String,
    drop: String,
    pickupLat: Number,
    pickupLng: Number,
    dropLat: Number,
    dropLng: Number,

    km: Number,
    fare: Number,
    vehicleType: String,

    // Drivers who received this ride notification
    notifiedDrivers: {
      type: [mongoose.Schema.Types.ObjectId],
      ref: 'User',
      default: []
    },

    // Ride status
    status: {
      type: String,
      default: 'requested'
    },

    // Cancellation
    cancelReason: String,
    cancelledBy: String,

    // Payment
    paymentMethod: {
      type: String,
      enum: ['cash', 'upi', 'card']
    },
    paymentStatus: {
      type: String,
      enum: ['pending', 'paid'],
      default: 'pending'
    },

    // Rating and review
    rating: {
      type: Number,
      min: 1,
      max: 5
    },
    review: String
  },
  { timestamps: true }
);

export default mongoose.model('Ride', rideSchema);
