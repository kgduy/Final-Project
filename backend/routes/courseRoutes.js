const express = require('express');
const {
  getCourses,
  getCategories,
  getMyTeachingCourses,
  getCourseById,
  createCourse,
  updateCourse,
  deleteCourse,
  addMaterial,
  deleteMaterial
} = require('../controllers/courseController');
const { protect, optionalAuth } = require('../middlewares/authMiddleware');
const { authorize } = require('../middlewares/roleMiddleware');
const upload = require('../middlewares/uploadMiddleware');

const router = express.Router();

router.get('/', optionalAuth, getCourses);
router.get('/categories', getCategories);
router.get('/my-teaching', protect, authorize('teacher'), getMyTeachingCourses);
router.get('/:id', optionalAuth, getCourseById);

router.post('/', protect, authorize('teacher'), createCourse);
router.put('/:id', protect, authorize('teacher'), updateCourse);
router.delete('/:id', protect, authorize('teacher'), deleteCourse);

router.post(
  '/:id/materials',
  protect,
  authorize('teacher'),
  upload.single('file'),
  addMaterial
);
router.delete(
  '/:id/materials/:materialId',
  protect,
  authorize('teacher'),
  deleteMaterial
);

module.exports = router;
