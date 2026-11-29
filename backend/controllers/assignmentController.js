const Course = require('../models/Course');
const Enrollment = require('../models/Enrollment');
const Assignment = require('../models/Assignment');
const Submission = require('../models/Submission');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');

const assertTeacherOwnsCourse = async (courseId, userId) => {
  const course = await Course.findById(courseId);
  if (!course) {
    throw new AppError('Không tìm thấy khóa học.', 404);
  }
  if (course.teacher.toString() !== userId.toString()) {
    throw new AppError('Bạn không có quyền thao tác trên khóa học này.', 403);
  }
  return course;
};

/**
 * POST /api/assignments/course/:courseId
 * Create an assignment in a course (Teacher owner).
 */
const createAssignment = asyncHandler(async (req, res) => {
  await assertTeacherOwnsCourse(req.params.courseId, req.user._id);

  const { title, description, dueDate, maxScore } = req.body;
  if (!title || !description || !dueDate) {
    throw new AppError('Vui lòng nhập đầy đủ tiêu đề, mô tả và hạn nộp.', 400);
  }

  const assignment = await Assignment.create({
    course: req.params.courseId,
    title: title.trim(),
    description: description.trim(),
    dueDate,
    maxScore: maxScore ? Number(maxScore) : 10
  });

  res.status(201).json({
    success: true,
    assignment
  });
});

/**
 * GET /api/assignments/course/:courseId
 * Get assignments for a course; students also receive their own submission per assignment.
 */
const getCourseAssignments = asyncHandler(async (req, res) => {
  const course = await Course.findById(req.params.courseId);
  if (!course) {
    throw new AppError('Không tìm thấy khóa học.', 404);
  }

  const isOwner =
    req.user.role === 'teacher' &&
    course.teacher.toString() === req.user._id.toString();
  const isAdmin = req.user.role === 'admin';

  if (!isOwner && !isAdmin) {
    const enrolled = await Enrollment.findOne({
      student: req.user._id,
      course: course._id
    });
    if (!enrolled) {
      throw new AppError('Bạn cần ghi danh vào khóa học để xem bài tập.', 403);
    }
  }

  const assignments = await Assignment.find({ course: course._id })
    .sort({ dueDate: 1 })
    .lean();

  if (req.user.role === 'student') {
    const assignmentIds = assignments.map((a) => a._id);
    const submissions = await Submission.find({
      student: req.user._id,
      assignment: { $in: assignmentIds }
    }).lean();
    const subMap = new Map(submissions.map((s) => [s.assignment.toString(), s]));

    return res.json({
      success: true,
      assignments: assignments.map((a) => ({
        ...a,
        mySubmission: subMap.get(a._id.toString()) || null
      }))
    });
  }

  const assignmentIds = assignments.map((a) => a._id);
  const subCounts = await Submission.aggregate([
    { $match: { assignment: { $in: assignmentIds } } },
    { $group: { _id: '$assignment', count: { $sum: 1 } } }
  ]);
  const countMap = new Map(subCounts.map((s) => [s._id.toString(), s.count]));

  res.json({
    success: true,
    assignments: assignments.map((a) => ({
      ...a,
      submissionCount: countMap.get(a._id.toString()) || 0
    }))
  });
});

/**
 * DELETE /api/assignments/:id
 * Delete an assignment and its submissions (Teacher owner).
 */
const deleteAssignment = asyncHandler(async (req, res) => {
  const assignment = await Assignment.findById(req.params.id);
  if (!assignment) {
    throw new AppError('Không tìm thấy bài tập.', 404);
  }
  await assertTeacherOwnsCourse(assignment.course, req.user._id);

  await Promise.all([
    Submission.deleteMany({ assignment: assignment._id }),
    Assignment.findByIdAndDelete(assignment._id)
  ]);

  res.json({
    success: true,
    message: 'Đã xóa bài tập.'
  });
});

/**
 * POST /api/assignments/:id/submit
 * Submit or update an assignment answer (text and/or uploaded file) for an enrolled student.
 */
const submitAssignment = asyncHandler(async (req, res) => {
  const assignment = await Assignment.findById(req.params.id);
  if (!assignment) {
    throw new AppError('Không tìm thấy bài tập.', 404);
  }

  const enrolled = await Enrollment.findOne({
    student: req.user._id,
    course: assignment.course
  });
  if (!enrolled) {
    throw new AppError('Bạn chưa ghi danh vào khóa học chứa bài tập này.', 403);
  }

  const textAnswer = req.body.textAnswer?.trim() || '';
  const fileUrl = req.file ? `/uploads/${req.file.filename}` : '';
  const fileName = req.file ? req.file.originalname : '';

  if (!textAnswer && !fileUrl) {
    throw new AppError('Vui lòng nhập nội dung bài làm hoặc tải lên file bài tập.', 400);
  }

  let submission = await Submission.findOne({
    assignment: assignment._id,
    student: req.user._id
  });

  if (submission) {
    if (submission.score !== null) {
      throw new AppError('Bài tập đã được chấm điểm, không thể nộp lại.', 400);
    }
    submission.textAnswer = textAnswer || submission.textAnswer;
    if (fileUrl) {
      submission.fileUrl = fileUrl;
      submission.fileName = fileName;
    }
    submission.submittedAt = new Date();
    await submission.save();
  } else {
    submission = await Submission.create({
      assignment: assignment._id,
      student: req.user._id,
      textAnswer,
      fileUrl,
      fileName
    });
  }

  res.status(201).json({
    success: true,
    message: 'Nộp bài tập thành công.',
    submission
  });
});

/**
 * GET /api/assignments/:id/submissions
 * View all student submissions for a given assignment (Teacher owner).
 */
const getAssignmentSubmissions = asyncHandler(async (req, res) => {
  const assignment = await Assignment.findById(req.params.id);
  if (!assignment) {
    throw new AppError('Không tìm thấy bài tập.', 404);
  }

  const course = await Course.findById(assignment.course);
  if (!course) {
    throw new AppError('Không tìm thấy khóa học.', 404);
  }
  const isOwner = course.teacher.toString() === req.user._id.toString();
  if (!isOwner && req.user.role !== 'admin') {
    throw new AppError('Bạn không có quyền xem bài nộp của bài tập này.', 403);
  }

  const submissions = await Submission.find({ assignment: assignment._id })
    .populate('student', 'name email')
    .sort({ submittedAt: -1 });

  res.json({
    success: true,
    assignment,
    submissions
  });
});

/**
 * PATCH /api/assignments/submissions/:submissionId/grade
 * Grade a student submission (Teacher owner).
 */
const gradeSubmission = asyncHandler(async (req, res) => {
  const { score, feedback } = req.body;
  if (score === undefined || score === null || score === '') {
    throw new AppError('Vui lòng nhập điểm số.', 400);
  }

  const submission = await Submission.findById(req.params.submissionId).populate(
    'assignment'
  );
  if (!submission) {
    throw new AppError('Không tìm thấy bài nộp.', 404);
  }

  await assertTeacherOwnsCourse(submission.assignment.course, req.user._id);

  const numericScore = Number(score);
  const maxScore = submission.assignment.maxScore || 10;
  if (Number.isNaN(numericScore) || numericScore < 0 || numericScore > maxScore) {
    throw new AppError(`Điểm phải nằm trong khoảng từ 0 đến ${maxScore}.`, 400);
  }

  submission.score = numericScore;
  submission.feedback = feedback?.trim() || '';
  submission.gradedAt = new Date();
  await submission.save();

  const populated = await Submission.findById(submission._id).populate(
    'student',
    'name email'
  );

  res.json({
    success: true,
    message: 'Chấm điểm thành công.',
    submission: populated
  });
});

/**
 * GET /api/assignments/my-grades
 * Return all submissions and grades for the authenticated student.
 */
const getMyGrades = asyncHandler(async (req, res) => {
  const submissions = await Submission.find({ student: req.user._id })
    .populate({
      path: 'assignment',
      populate: { path: 'course', select: 'title category' }
    })
    .sort({ submittedAt: -1 });

  res.json({
    success: true,
    submissions: submissions.filter((s) => s.assignment && s.assignment.course)
  });
});

module.exports = {
  createAssignment,
  getCourseAssignments,
  deleteAssignment,
  submitAssignment,
  getAssignmentSubmissions,
  gradeSubmission,
  getMyGrades
};
