const express = require('express');
const {
  getProjects,
  getProjectById,
  createProject,
  updateProject,
  deleteProject,
  addProjectMember,
  removeProjectMember,
} = require('../controllers/projectController');
const authenticate = require('../middleware/authMiddleware');
const { requireProjectRole } = require('../middleware/rbacMiddleware');

const router = express.Router();

router.use(authenticate);

router.get('/', getProjects);
router.post('/', createProject);
router.get('/:id', getProjectById);
router.put('/:id', requireProjectRole(['ADMIN']), updateProject);
router.delete('/:id', requireProjectRole(['ADMIN']), deleteProject);
router.post('/:id/members', requireProjectRole(['ADMIN']), addProjectMember);
router.delete('/:id/members/:userId', requireProjectRole(['ADMIN']), removeProjectMember);

module.exports = router;
