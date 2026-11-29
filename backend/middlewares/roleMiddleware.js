const AppError = require('../utils/AppError');

/**
 * Restrict route access to specific user roles.
 */
const authorize = (...allowedRoles) => (req, res, next) => {
  if (!req.user || !allowedRoles.includes(req.user.role)) {
    return next(
      new AppError('Bạn không có quyền thực hiện thao tác này.', 403)
    );
  }
  next();
};

module.exports = { authorize };
