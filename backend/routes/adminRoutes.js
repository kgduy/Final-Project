const express = require('express');
const {
  getStats,
  getAllUsers,
  toggleUserLock,
  getAllCoursesAdmin,
  updateCourseAdmin,
  deleteCourseAdmin
} = require('../controllers/adminController');
const { protect } = require('../middlewares/authMiddleware');
const { authorize } = require('../middlewares/roleMiddleware');

const router = express.Router();

router.use(protect, authorize('admin'));

router.get('/stats', getStats);
router.get('/users', getAllUsers);
router.patch('/users/:id/toggle-lock', toggleUserLock);
router.get('/courses', getAllCoursesAdmin);
router.patch('/courses/:id', updateCourseAdmin);
router.delete('/courses/:id', deleteCourseAdmin);

module.exports = router;
