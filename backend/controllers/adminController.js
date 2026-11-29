const User = require('../models/User');
const Course = require('../models/Course');
const Enrollment = require('../models/Enrollment');
const Assignment = require('../models/Assignment');
const Submission = require('../models/Submission');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');

/**
 * GET /api/admin/stats
 * System-wide overview metrics for Admin dashboard.
 */
const getStats = asyncHandler(async (req, res) => {
  const [totalUsers, teachers, students, lockedUsers, totalCourses, openCourses, totalEnrollments] =
    await Promise.all([
      User.countDocuments(),
      User.countDocuments({ role: 'teacher' }),
      User.countDocuments({ role: 'student' }),
      User.countDocuments({ isLocked: true }),
      Course.countDocuments(),
      Course.countDocuments({ status: 'open' }),
      Enrollment.countDocuments()
    ]);

  res.json({
    success: true,
    stats: {
      totalUsers,
      teachers,
      students,
      lockedUsers,
      totalCourses,
      openCourses,
      totalEnrollments
    }
  });
});

/**
 * GET /api/admin/users
 * List all users with optional role and search filters.
 */
const getAllUsers = asyncHandler(async (req, res) => {
  const { role, q } = req.query;
  const filter = {};

  if (role && ['admin', 'teacher', 'student'].includes(role)) {
    filter.role = role;
  }
  if (q && q.trim()) {
    const regex = new RegExp(q.trim(), 'i');
    filter.$or = [{ name: regex }, { email: regex }];
  }

  const users = await User.find(filter)
    .select('-password')
    .sort({ createdAt: -1 });

  res.json({
    success: true,
    users
  });
});

/**
 * PATCH /api/admin/users/:id/toggle-lock
 * Lock or unlock a user account.
 */
const toggleUserLock = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id).select('-password');
  if (!user) {
    throw new AppError('Không tìm thấy người dùng.', 404);
  }

  if (user._id.toString() === req.user._id.toString()) {
    throw new AppError('Không thể tự khóa tài khoản quản trị viên của chính bạn.', 400);
  }

  user.isLocked = !user.isLocked;
  await user.save();

  res.json({
    success: true,
    message: user.isLocked ? 'Đã khóa tài khoản.' : 'Đã mở khóa tài khoản.',
    user
  });
});

/**
 * GET /api/admin/courses
 * List all courses across the system with enrollment counts.
 */
const getAllCoursesAdmin = asyncHandler(async (req, res) => {
  const { category, status, q } = req.query;
  const filter = {};

  if (category && category !== 'all') {
    filter.category = category;
  }
  if (status && ['open', 'closed'].includes(status)) {
    filter.status = status;
  }
  if (q && q.trim()) {
    filter.title = new RegExp(q.trim(), 'i');
  }

  const courses = await Course.find(filter)
    .populate('teacher', 'name email isLocked')
    .sort({ createdAt: -1 })
    .lean();

  const courseIds = courses.map((c) => c._id);
  const enrollmentCounts = await Enrollment.aggregate([
    { $match: { course: { $in: courseIds } } },
    { $group: { _id: '$course', count: { $sum: 1 } } }
  ]);
  const countMap = new Map(
    enrollmentCounts.map((item) => [item._id.toString(), item.count])
  );

  const enriched = courses.map((course) => ({
    ...course,
    materialCount: course.materials?.length || 0,
    enrollmentCount: countMap.get(course._id.toString()) || 0
  }));

  res.json({
    success: true,
    courses: enriched
  });
});

/**
 * PATCH /api/admin/courses/:id
 * Update course status or category by Admin.
 */
const updateCourseAdmin = asyncHandler(async (req, res) => {
  const { status, category } = req.body;
  const course = await Course.findById(req.params.id);
  if (!course) {
    throw new AppError('Không tìm thấy khóa học.', 404);
  }

  if (status && ['open', 'closed'].includes(status)) {
    course.status = status;
  }
  if (category && category.trim()) {
    course.category = category.trim();
  }

  await course.save();
  const populated = await Course.findById(course._id).populate(
    'teacher',
    'name email'
  );

  res.json({
    success: true,
    course: populated
  });
});

/**
 * DELETE /api/admin/courses/:id
 * Delete any course and clean up related records.
 */
const deleteCourseAdmin = asyncHandler(async (req, res) => {
  const course = await Course.findById(req.params.id);
  if (!course) {
    throw new AppError('Không tìm thấy khóa học.', 404);
  }

  const assignments = await Assignment.find({ course: course._id }).select('_id');
  const assignmentIds = assignments.map((a) => a._id);

  await Promise.all([
    Submission.deleteMany({ assignment: { $in: assignmentIds } }),
    Assignment.deleteMany({ course: course._id }),
    Enrollment.deleteMany({ course: course._id }),
    Course.findByIdAndDelete(course._id)
  ]);

  res.json({
    success: true,
    message: 'Đã xóa khóa học và toàn bộ dữ liệu liên quan.'
  });
});

module.exports = {
  getStats,
  getAllUsers,
  toggleUserLock,
  getAllCoursesAdmin,
  updateCourseAdmin,
  deleteCourseAdmin
};
