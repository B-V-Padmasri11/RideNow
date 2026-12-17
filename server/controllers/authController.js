
import User from '../models/User.js';
import generateToken from '../utils/generateToken.js';

const userData = (user) => ({
  _id: user._id,
  name: user.name,
  email: user.email,
  phone: user.phone || '',
  role: user.role,
  token: generateToken(user._id)
});

// User registration
export const registerUser = async (req, res, next) => {
  try {
    const { name, email, password, phone } = req.body;

    if (
      !name?.trim() ||
      !email?.trim() ||
      !password ||
      password.length < 6 ||
      !/^[0-9]{10}$/.test(phone || '')
    ) {
      return res.status(400).json({
        success: false,
        message: 'Enter name, valid email, 10-digit phone number and password (minimum 6 characters)'
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    const existingUser = await User.findOne({
      email: normalizedEmail
    });

    if (existingUser) {
      return res.status(400).json({
        success: false,
        message: 'User already exists'
      });
    }

    const role =
      normalizedEmail === process.env.ADMIN_EMAIL?.trim().toLowerCase()
        ? 'admin'
        : 'rider';

    const user = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      phone: phone.trim(),
      password,
      role
    });

    res.status(201).json({
      success: true,
      data: userData(user)
    });
  } catch (error) {
    next(error);
  }
};

// User login
export const loginUser = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (!email?.trim() || !password) {
      return res.status(400).json({
        success: false,
        message: 'Enter email and password'
      });
    }

    const user = await User.findOne({
      email: email.trim().toLowerCase()
    });

    if (!user || !(await user.comparePassword(password))) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password'
      });
    }

    if (user.blocked) {
      return res.status(403).json({
        success: false,
        message: 'Your account is blocked. Contact admin.'
      });
    }

    res.json({
      success: true,
      data: userData(user)
    });
  } catch (error) {
    next(error);
  }
};

// Get logged-in user profile
export const getUserProfile = (req, res) => {
  res.json({
    success: true,
    data: {
      _id: req.user._id,
      name: req.user.name,
      email: req.user.email,
      phone: req.user.phone || '',
      role: req.user.role,
      createdAt: req.user.createdAt
    }
  });
};

// Update logged-in user profile
export const updateUserProfile = async (req, res, next) => {
  try {
    const { name, phone } = req.body;

    if (!name?.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Name is required'
      });
    }

    if (!/^[0-9]{10}$/.test(phone || '')) {
      return res.status(400).json({
        success: false,
        message: 'Enter a valid 10-digit phone number'
      });
    }

    const user = await User.findById(req.user._id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    user.name = name.trim();
    user.phone = phone.trim();

    await user.save();

    res.json({
      success: true,
      message: 'Profile updated successfully',
      data: {
        _id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone || '',
        role: user.role,
        createdAt: user.createdAt
      }
    });
  } catch (error) {
    next(error);
  }
};
