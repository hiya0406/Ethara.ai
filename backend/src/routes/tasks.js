const express = require('express');
const {
  getTasks,
  getTaskById,
  createTask,
  updateTask,
  deleteTask,
  createComment,
} = require('../controllers/taskController');
const authenticate = require('../middleware/authMiddleware');
const { requireProjectRole } = require('../middleware/rbacMiddleware');

const router = express.Router();

router.use(authenticate);

router.get('/', getTasks);
router.post('/', requireProjectRole(['ADMIN', 'MEMBER']), createTask);
router.get('/:id', getTaskById);
router.put('/:id', requireProjectRole(['ADMIN', 'MEMBER']), updateTask);
router.delete('/:id', requireProjectRole(['ADMIN']), deleteTask);
router.post('/:id/comments', requireProjectRole(['ADMIN', 'MEMBER']), createComment);

module.exports = router;
