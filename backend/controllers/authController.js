const jwt = require('jsonwebtoken');
const User = require('../models/User');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');

const signToken = (userId) =>
  jwt.sign({ id: userId }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d'
  });

const formatUserPayload = (user) => ({
  id: user._id,
  name: user.name,
  email: user.email,
  role: user.role,
  isLocked: user.isLocked
});

/**
 * POST /api/auth/register
 * Register a new student or teacher account.
 */
const register = asyncHandler(async (req, res) => {
  const { name, email, password, role } = req.body;

  if (!name || !email || !password) {
    throw new AppError('Vui lòng điền đầy đủ họ tên, email và mật khẩu.', 400);
  }

  const allowedPublicRoles = ['student', 'teacher'];
  const assignedRole = allowedPublicRoles.includes(role) ? role : 'student';

  const existingUser = await User.findOne({ email: email.toLowerCase().trim() });
  if (existingUser) {
    throw new AppError('Email này đã được đăng ký.', 409);
  }

  const user = await User.create({
    name: name.trim(),
    email: email.toLowerCase().trim(),
    password,
    role: assignedRole
  });

  const token = signToken(user._id);

  res.status(201).json({
    success: true,
    token,
    user: formatUserPayload(user)
  });
});

/**
 * POST /api/auth/login
 * Authenticate user and issue JWT token.
 */
const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    throw new AppError('Vui lòng nhập email và mật khẩu.', 400);
  }

  const user = await User.findOne({ email: email.toLowerCase().trim() }).select(
    '+password'
  );
  if (!user || !(await user.comparePassword(password))) {
    throw new AppError('Email hoặc mật khẩu không chính xác.', 401);
  }

  if (user.isLocked) {
    throw new AppError('Tài khoản của bạn đã bị khóa bởi quản trị viên.', 403);
  }

  const token = signToken(user._id);

  res.json({
    success: true,
    token,
    user: formatUserPayload(user)
  });
});

/**
 * GET /api/auth/me
 * Return authenticated user's profile.
 */
const getMe = asyncHandler(async (req, res) => {
  res.json({
    success: true,
    user: formatUserPayload(req.user)
  });
});

module.exports = { register, login, getMe };
