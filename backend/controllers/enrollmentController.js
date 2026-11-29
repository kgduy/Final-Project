const Course = require('../models/Course');
const Enrollment = require('../models/Enrollment');
const Assignment = require('../models/Assignment');
const Submission = require('../models/Submission');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { calculateCourseProgress } = require('../utils/courseProgress');

/**
 * POST /api/enrollments
 * Enroll the authenticated student in an open course.
 */
const enrollCourse = asyncHandler(async (req, res) => {
  const { courseId } = req.body;
  if (!courseId) {
    throw new AppError('Thiếu mã khóa học.', 400);
  }

  const course = await Course.findById(courseId);
  if (!course) {
    throw new AppError('Không tìm thấy khóa học.', 404);
  }
  if (course.status !== 'open') {
    throw new AppError('Khóa học này hiện đang đóng ghi danh.', 400);
  }

  const existing = await Enrollment.findOne({
    student: req.user._id,
    course: courseId
  });
  if (existing) {
    throw new AppError('Bạn đã ghi danh khóa học này rồi.', 409);
  }

  const enrollment = await Enrollment.create({
    student: req.user._id,
    course: courseId
  });

  res.status(201).json({
    success: true,
    message: 'Ghi danh khóa học thành công.',
    enrollment
  });
});

/**
 * GET /api/enrollments/my-courses
 * Return courses enrolled by the student with calculated learning progress.
 */
const getMyEnrollments = asyncHandler(async (req, res) => {
  const enrollments = await Enrollment.find({ student: req.user._id })
    .populate({
      path: 'course',
      populate: { path: 'teacher', select: 'name email' }
    })
    .sort({ enrolledAt: -1 })
    .lean();

  const validEnrollments = enrollments.filter((e) => e.course);
  const courseIds = validEnrollments.map((e) => e.course._id);

  const assignments = await Assignment.find({ course: { $in: courseIds } })
    .select('_id course')
    .lean();
  const assignmentIds = assignments.map((a) => a._id);

  const submissions = await Submission.find({
    student: req.user._id,
    assignment: { $in: assignmentIds }
  })
    .select('assignment')
    .lean();

  const submittedSet = new Set(submissions.map((s) => s.assignment.toString()));

  const assignmentsByCourse = new Map();
  for (const assignment of assignments) {
    const key = assignment.course.toString();
    if (!assignmentsByCourse.has(key)) {
      assignmentsByCourse.set(key, []);
    }
    assignmentsByCourse.get(key).push(assignment._id.toString());
  }

  const courses = validEnrollments.map((enrollment) => {
    const course = enrollment.course;
    const courseAssignIds = assignmentsByCourse.get(course._id.toString()) || [];
    const submittedCount = courseAssignIds.filter((id) =>
      submittedSet.has(id)
    ).length;

    const totalMaterials = course.materials?.length || 0;
    const completedMaterialsCount = enrollment.completedMaterials?.length || 0;

    const progressPercent = calculateCourseProgress({
      totalMaterials,
      completedMaterialsCount,
      totalAssignments: courseAssignIds.length,
      submittedAssignmentsCount: submittedCount
    });

    return {
      enrollmentId: enrollment._id,
      enrolledAt: enrollment.enrolledAt,
      progressPercent,
      completedMaterialsCount,
      totalMaterials,
      submittedAssignmentsCount: submittedCount,
      totalAssignments: courseAssignIds.length,
      course: {
        _id: course._id,
        title: course.title,
        description: course.description,
        category: course.category,
        status: course.status,
        teacher: course.teacher
      }
    };
  });

  res.json({
    success: true,
    enrollments: courses
  });
});

/**
 * PATCH /api/enrollments/:courseId/progress
 * Toggle completion state for a specific material inside an enrolled course.
 */
const toggleMaterialProgress = asyncHandler(async (req, res) => {
  const { materialId } = req.body;
  if (!materialId) {
    throw new AppError('Thiếu mã tài liệu.', 400);
  }

  const enrollment = await Enrollment.findOne({
    student: req.user._id,
    course: req.params.courseId
  });
  if (!enrollment) {
    throw new AppError('Bạn chưa ghi danh khóa học này.', 403);
  }

  const course = await Course.findById(req.params.courseId);
  if (!course || !course.materials.id(materialId)) {
    throw new AppError('Tài liệu không tồn tại trong khóa học.', 404);
  }

  const index = enrollment.completedMaterials.findIndex(
    (id) => id.toString() === materialId.toString()
  );

  if (index === -1) {
    enrollment.completedMaterials.push(materialId);
  } else {
    enrollment.completedMaterials.splice(index, 1);
  }

  await enrollment.save();

  res.json({
    success: true,
    completedMaterials: enrollment.completedMaterials
  });
});

/**
 * GET /api/enrollments/course/:courseId/students
 * Return enrolled students and their progress for Teacher owner or Admin.
 */
const getCourseStudents = asyncHandler(async (req, res) => {
  const course = await Course.findById(req.params.courseId);
  if (!course) {
    throw new AppError('Không tìm thấy khóa học.', 404);
  }

  const isOwner = course.teacher.toString() === req.user._id.toString();
  if (!isOwner && req.user.role !== 'admin') {
    throw new AppError('Bạn không có quyền xem danh sách sinh viên lớp này.', 403);
  }

  const [enrollments, assignments] = await Promise.all([
    Enrollment.find({ course: course._id })
      .populate('student', 'name email isLocked')
      .sort({ enrolledAt: -1 })
      .lean(),
    Assignment.find({ course: course._id }).select('_id').lean()
  ]);

  const assignmentIds = assignments.map((a) => a._id);
  const submissions = await Submission.find({
    assignment: { $in: assignmentIds }
  })
    .select('student assignment')
    .lean();

  const submissionsByStudent = new Map();
  for (const sub of submissions) {
    const key = sub.student.toString();
    submissionsByStudent.set(key, (submissionsByStudent.get(key) || 0) + 1);
  }

  const totalMaterials = course.materials?.length || 0;
  const students = enrollments
    .filter((e) => e.student)
    .map((e) => {
      const submittedCount = submissionsByStudent.get(e.student._id.toString()) || 0;
      const completedMaterialsCount = e.completedMaterials?.length || 0;
      return {
        enrollmentId: e._id,
        enrolledAt: e.enrolledAt,
        student: e.student,
        completedMaterialsCount,
        totalMaterials,
        submittedAssignmentsCount: submittedCount,
        totalAssignments: assignmentIds.length,
        progressPercent: calculateCourseProgress({
          totalMaterials,
          completedMaterialsCount,
          totalAssignments: assignmentIds.length,
          submittedAssignmentsCount: submittedCount
        })
      };
    });

  res.json({
    success: true,
    students
  });
});

module.exports = {
  enrollCourse,
  getMyEnrollments,
  toggleMaterialProgress,
  getCourseStudents
};
