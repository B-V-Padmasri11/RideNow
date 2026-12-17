import mongoose from 'mongoose';
import User from '../models/User.js';
import dotenv from 'dotenv';

dotenv.config();

const resetAdmin = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);

    const admin = await User.findOne({
      email: 'admin@ridenow.com'
    });

    if (!admin) {
      console.log('Admin account not found');
      return;
    }

    admin.password = 'Admin@123';
    await admin.save();
    const verified = await admin.comparePassword('Admin@123');
console.log('Password verification:', verified);

    console.log('Admin password reset successfully!');
    console.log('Email: admin@ridenow.com');
    console.log('New password: Admin@123');

  } catch (error) {
    console.log(error.message);
  } finally {
    await mongoose.disconnect();
  }
};

resetAdmin();