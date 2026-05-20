const prisma = require('../utils/db');

const requireProjectRole = (allowedRoles = ['ADMIN', 'MEMBER']) => {
  return async (req, res, next) => {
    try {
      const userId = req.user.id;
      const systemRole = req.user.systemRole;

      // System Admin overrides project boundaries
      if (systemRole === 'ADMIN') {
        req.projectRole = 'ADMIN';
        return next();
      }

      // Find the project ID from req.params or req.query or req.body
      let projectId = req.params.projectId || req.params.id;
      
      // If we are routing inside /api/tasks and we have a task ID in req.params.id
      if (req.baseUrl.includes('tasks') && req.params.id) {
        const taskId = parseInt(req.params.id);
        if (!isNaN(taskId)) {
          const task = await prisma.task.findUnique({
            where: { id: taskId },
            select: { projectId: true }
          });
          if (!task) {
            return res.status(404).json({ error: 'Task not found.' });
          }
          projectId = task.projectId;
        }
      }

      if (!projectId) {
        // If it's a POST to create a task, projectId is in req.body
        if (req.method === 'POST' && req.body.projectId) {
          projectId = req.body.projectId;
        } else {
          return res.status(400).json({ error: 'Project context is required.' });
        }
      }

      const pId = parseInt(projectId);
      if (isNaN(pId)) {
        return res.status(400).json({ error: 'Invalid Project ID.' });
      }

      // Fetch the project to verify it exists and check ownership
      const project = await prisma.project.findUnique({
        where: { id: pId },
        select: { ownerId: true }
      });

      if (!project) {
        return res.status(404).json({ error: 'Project not found.' });
      }

      // Project owner has implicit ADMIN privileges
      if (project.ownerId === userId) {
        req.projectRole = 'ADMIN';
        return next();
      }

      // Fetch the project member role
      const memberRecord = await prisma.projectMember.findUnique({
        where: {
          projectId_userId: {
            projectId: pId,
            userId: userId,
          },
        },
      });

      if (!memberRecord) {
        return res.status(403).json({ error: 'Access denied. You are not a member of this project.' });
      }

      if (!allowedRoles.includes(memberRecord.role)) {
        return res.status(403).json({ error: 'Access denied. Insufficient project permissions.' });
      }

      req.projectRole = memberRecord.role;
      next();
    } catch (error) {
      console.error('RBAC middleware error:', error);
      res.status(500).json({ error: 'Internal server error.' });
    }
  };
};

module.exports = {
  requireProjectRole,
};
