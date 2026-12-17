
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true, minlength: 6 },
    role: {
      type: String,
      enum: ['rider', 'driver', 'operator', 'admin'],
      default: 'rider'
    },
    blocked: { type: Boolean, default: false },

    // Driver details
    phone: String,
    licenceNo: String,
    vehicleType: { type: String, enum: ['bike', 'auto', 'cab'] },
    vehicleNo: String,
    vehicleModel: String,
    approved: { type: Boolean, default: false },
    rejected: { type: Boolean, default: false },

    // Driver availability + live location
    isOnline: { type: Boolean, default: false },
    lat: Number,
    lng: Number,

    // Firebase push notification tokens
    fcmTokens: {
      type: [String],
      default: []
    },

    // Driver rating
    ratingAvg: { type: Number, default: 0 },
    ratingCount: { type: Number, default: 0 }
  },
  { timestamps: true }
);

// Password encryption
userSchema.pre('save', async function () {
  if (this.isModified('password')) {
    this.password = await bcrypt.hash(this.password, 10);
  }
});

// Password verification
userSchema.methods.comparePassword = function (password) {
  return bcrypt.compare(password, this.password);
};

export default mongoose.model('User', userSchema);
