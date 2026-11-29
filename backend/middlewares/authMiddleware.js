const jwt = require('jsonwebtoken');
const User = require('../models/User');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');

/**
 * Verify JWT Bearer token and attach authenticated user to req.user.
 */
const protect = asyncHandler(async (req, res, next) => {
  const authHeader = req.headers.authorization || '';
  if (!authHeader.startsWith('Bearer ')) {
    throw new AppError('Bạn chưa đăng nhập. Vui lòng cung cấp token.', 401);
  }

  const token = authHeader.split(' ')[1];
  const decoded = jwt.verify(token, process.env.JWT_SECRET);

  const user = await User.findById(decoded.id).select('-password');
  if (!user) {
    throw new AppError('Tài khoản không còn tồn tại.', 401);
  }

  if (user.isLocked) {
    throw new AppError('Tài khoản của bạn đã bị quản trị viên khóa.', 403);
  }

  req.user = user;
  next();
});

/**
 * Optionally decode JWT if present without blocking unauthenticated requests.
 */
const optionalAuth = asyncHandler(async (req, res, next) => {
  const authHeader = req.headers.authorization || '';
  if (!authHeader.startsWith('Bearer ')) {
    return next();
  }

  try {
    const token = authHeader.split(' ')[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.id).select('-password');
    if (user && !user.isLocked) {
      req.user = user;
    }
  } catch {
    // Ignore invalid optional tokens for public routes
  }
  next();
});

module.exports = { protect, optionalAuth };
