const express = require('express');
const {
  enrollCourse,
  getMyEnrollments,
  toggleMaterialProgress,
  getCourseStudents
} = require('../controllers/enrollmentController');
const { protect } = require('../middlewares/authMiddleware');
const { authorize } = require('../middlewares/roleMiddleware');

const router = express.Router();

router.use(protect);

router.post('/', authorize('student'), enrollCourse);
router.get('/my-courses', authorize('student'), getMyEnrollments);
router.patch('/:courseId/progress', authorize('student'), toggleMaterialProgress);
router.get(
  '/course/:courseId/students',
  authorize('teacher', 'admin'),
  getCourseStudents
);

module.exports = router;
