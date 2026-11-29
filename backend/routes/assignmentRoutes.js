const express = require('express');
const {
  createAssignment,
  getCourseAssignments,
  deleteAssignment,
  submitAssignment,
  getAssignmentSubmissions,
  gradeSubmission,
  getMyGrades
} = require('../controllers/assignmentController');
const { protect } = require('../middlewares/authMiddleware');
const { authorize } = require('../middlewares/roleMiddleware');
const upload = require('../middlewares/uploadMiddleware');

const router = express.Router();

router.use(protect);

router.get('/my-grades', authorize('student'), getMyGrades);

router.post('/course/:courseId', authorize('teacher'), createAssignment);
router.get(
  '/course/:courseId',
  authorize('student', 'teacher', 'admin'),
  getCourseAssignments
);

router.delete('/:id', authorize('teacher'), deleteAssignment);
router.post(
  '/:id/submit',
  authorize('student'),
  upload.single('file'),
  submitAssignment
);
router.get(
  '/:id/submissions',
  authorize('teacher', 'admin'),
  getAssignmentSubmissions
);
router.patch(
  '/submissions/:submissionId/grade',
  authorize('teacher'),
  gradeSubmission
);

module.exports = router;
