const Course = require('../models/Course');
const Enrollment = require('../models/Enrollment');
const Assignment = require('../models/Assignment');
const Submission = require('../models/Submission');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');

const assertCourseOwner = (course, userId) => {
  if (course.teacher.toString() !== userId.toString()) {
    throw new AppError('Bạn chỉ có thể thao tác trên khóa học do mình tạo.', 403);
  }
};

/**
 * GET /api/courses
 * List open courses with optional search, category filter, and enrollment state.
 */
const getCourses = asyncHandler(async (req, res) => {
  const { q, category } = req.query;
  const filter = { status: 'open' };

  if (category && category !== 'all') {
    filter.category = category;
  }
  if (q && q.trim()) {
    const regex = new RegExp(q.trim(), 'i');
    filter.$or = [{ title: regex }, { description: regex }];
  }

  const courses = await Course.find(filter)
    .populate('teacher', 'name email')
    .sort({ createdAt: -1 })
    .lean();

  const courseIds = courses.map((c) => c._id);
  const [enrollmentCounts, studentEnrollments] = await Promise.all([
    Enrollment.aggregate([
      { $match: { course: { $in: courseIds } } },
      { $group: { _id: '$course', count: { $sum: 1 } } }
    ]),
    req.user && req.user.role === 'student'
      ? Enrollment.find({ student: req.user._id, course: { $in: courseIds } }).select(
          'course'
        )
      : []
  ]);

  const countMap = new Map(
    enrollmentCounts.map((item) => [item._id.toString(), item.count])
  );
  const enrolledSet = new Set(
    studentEnrollments.map((item) => item.course.toString())
  );

  const result = courses.map((course) => ({
    _id: course._id,
    title: course.title,
    description: course.description,
    category: course.category,
    teacher: course.teacher,
    status: course.status,
    materialCount: course.materials?.length || 0,
    enrollmentCount: countMap.get(course._id.toString()) || 0,
    isEnrolled: enrolledSet.has(course._id.toString()),
    createdAt: course.createdAt
  }));

  res.json({
    success: true,
    courses: result
  });
});

/**
 * GET /api/courses/categories
 * Return distinct course categories across open courses.
 */
const getCategories = asyncHandler(async (req, res) => {
  const categories = await Course.distinct('category');
  res.json({
    success: true,
    categories: categories.filter(Boolean).sort()
  });
});

/**
 * GET /api/courses/my-teaching
 * Return courses owned by the authenticated teacher.
 */
const getMyTeachingCourses = asyncHandler(async (req, res) => {
  const courses = await Course.find({ teacher: req.user._id })
    .sort({ createdAt: -1 })
    .lean();

  const courseIds = courses.map((c) => c._id);
  const [enrollmentCounts, assignmentCounts] = await Promise.all([
    Enrollment.aggregate([
      { $match: { course: { $in: courseIds } } },
      { $group: { _id: '$course', count: { $sum: 1 } } }
    ]),
    Assignment.aggregate([
      { $match: { course: { $in: courseIds } } },
      { $group: { _id: '$course', count: { $sum: 1 } } }
    ])
  ]);

  const enrollMap = new Map(
    enrollmentCounts.map((item) => [item._id.toString(), item.count])
  );
  const assignMap = new Map(
    assignmentCounts.map((item) => [item._id.toString(), item.count])
  );

  const enriched = courses.map((course) => ({
    ...course,
    materialCount: course.materials?.length || 0,
    enrollmentCount: enrollMap.get(course._id.toString()) || 0,
    assignmentCount: assignMap.get(course._id.toString()) || 0
  }));

  res.json({
    success: true,
    courses: enriched
  });
});

/**
 * GET /api/courses/:id
 * Return course details; full materials are visible to enrolled students, owner teacher, or admin.
 */
const getCourseById = asyncHandler(async (req, res) => {
  const course = await Course.findById(req.params.id)
    .populate('teacher', 'name email')
    .lean();

  if (!course) {
    throw new AppError('Không tìm thấy khóa học.', 404);
  }

  const enrollmentCount = await Enrollment.countDocuments({ course: course._id });
  const assignmentCount = await Assignment.countDocuments({ course: course._id });

  const isOwner =
    req.user &&
    req.user.role === 'teacher' &&
    course.teacher._id.toString() === req.user._id.toString();
  const isAdmin = req.user && req.user.role === 'admin';

  let enrollment = null;
  if (req.user && req.user.role === 'student') {
    enrollment = await Enrollment.findOne({
      student: req.user._id,
      course: course._id
    }).lean();
  }

  const hasAccess = Boolean(isOwner || isAdmin || enrollment);

  res.json({
    success: true,
    hasAccess,
    isEnrolled: Boolean(enrollment),
    completedMaterials: enrollment ? enrollment.completedMaterials : [],
    course: {
      ...course,
      enrollmentCount,
      assignmentCount,
      materialCount: course.materials?.length || 0,
      materials: hasAccess ? course.materials : []
    }
  });
});

/**
 * POST /api/courses
 * Create a new course (Teacher).
 */
const createCourse = asyncHandler(async (req, res) => {
  const { title, description, category, status } = req.body;

  if (!title || !description) {
    throw new AppError('Vui lòng nhập tên và mô tả khóa học.', 400);
  }

  const course = await Course.create({
    title: title.trim(),
    description: description.trim(),
    category: category?.trim() || 'Lập trình Web',
    status: status === 'closed' ? 'closed' : 'open',
    teacher: req.user._id
  });

  res.status(201).json({
    success: true,
    course
  });
});

/**
 * PUT /api/courses/:id
 * Update course metadata (Teacher owner).
 */
const updateCourse = asyncHandler(async (req, res) => {
  const course = await Course.findById(req.params.id);
  if (!course) {
    throw new AppError('Không tìm thấy khóa học.', 404);
  }
  assertCourseOwner(course, req.user._id);

  const { title, description, category, status } = req.body;
  if (title !== undefined) course.title = title.trim();
  if (description !== undefined) course.description = description.trim();
  if (category !== undefined) course.category = category.trim();
  if (status && ['open', 'closed'].includes(status)) course.status = status;

  await course.save();

  res.json({
    success: true,
    course
  });
});

/**
 * DELETE /api/courses/:id
 * Delete a course and its related enrollments, assignments, and submissions.
 */
const deleteCourse = asyncHandler(async (req, res) => {
  const course = await Course.findById(req.params.id);
  if (!course) {
    throw new AppError('Không tìm thấy khóa học.', 404);
  }
  assertCourseOwner(course, req.user._id);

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
    message: 'Đã xóa khóa học thành công.'
  });
});

/**
 * POST /api/courses/:id/materials
 * Add PDF (uploaded or URL), video link, or reading content to a course.
 */
const addMaterial = asyncHandler(async (req, res) => {
  const course = await Course.findById(req.params.id);
  if (!course) {
    throw new AppError('Không tìm thấy khóa học.', 404);
  }
  assertCourseOwner(course, req.user._id);

  const { title, type, url, content } = req.body;
  if (!title || !type) {
    throw new AppError('Vui lòng nhập tiêu đề và chọn loại tài liệu.', 400);
  }

  let finalUrl = url?.trim() || '';
  let fileName = '';

  if (req.file) {
    finalUrl = `/uploads/${req.file.filename}`;
    fileName = req.file.originalname;
  }

  if (type === 'pdf' && !finalUrl) {
    throw new AppError('Vui lòng tải lên file PDF hoặc cung cấp liên kết PDF.', 400);
  }
  if (type === 'video' && !finalUrl) {
    throw new AppError('Vui lòng nhập đường dẫn video.', 400);
  }
  if (type === 'reading' && (!content || !content.trim())) {
    throw new AppError('Vui lòng nhập nội dung bài đọc.', 400);
  }

  course.materials.push({
    title: title.trim(),
    type,
    url: finalUrl,
    fileName,
    content: content?.trim() || ''
  });

  await course.save();

  res.status(201).json({
    success: true,
    materials: course.materials
  });
});

/**
 * DELETE /api/courses/:id/materials/:materialId
 * Remove a material from a course and update student completion arrays.
 */
const deleteMaterial = asyncHandler(async (req, res) => {
  const course = await Course.findById(req.params.id);
  if (!course) {
    throw new AppError('Không tìm thấy khóa học.', 404);
  }
  assertCourseOwner(course, req.user._id);

  const material = course.materials.id(req.params.materialId);
  if (!material) {
    throw new AppError('Không tìm thấy tài liệu.', 404);
  }

  material.deleteOne();
  await Promise.all([
    course.save(),
    Enrollment.updateMany(
      { course: course._id },
      { $pull: { completedMaterials: req.params.materialId } }
    )
  ]);

  res.json({
    success: true,
    materials: course.materials
  });
});

module.exports = {
  getCourses,
  getCategories,
  getMyTeachingCourses,
  getCourseById,
  createCourse,
  updateCourse,
  deleteCourse,
  addMaterial,
  deleteMaterial
};
