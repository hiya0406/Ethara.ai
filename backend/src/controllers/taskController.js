const prisma = require('../utils/db');

const getTasks = async (req, res) => {
  try {
    const userId = req.user.id;
    const systemRole = req.user.systemRole;
    const { projectId, assigneeId, status, priority, search } = req.query;

    let filter = {};

    // 1. Project level filtering or general scoping
    if (projectId) {
      const pId = parseInt(projectId);
      if (isNaN(pId)) return res.status(400).json({ error: 'Invalid project ID.' });

      // RBAC check: unless System Admin, user must be a member of the project to query its tasks
      if (systemRole !== 'ADMIN') {
        const isMember = await prisma.projectMember.findUnique({
          where: {
            projectId_userId: {
              projectId: pId,
              userId,
            },
          },
        });
        if (!isMember) {
          return res.status(403).json({ error: 'Access denied. Not a member of this project.' });
        }
      }
      filter.projectId = pId;
    } else if (systemRole !== 'ADMIN') {
      // Global task query: user only sees tasks from projects they belong to
      filter.project = {
        OR: [
          { ownerId: userId },
          {
            members: {
              some: { userId },
            },
          },
        ],
      };
    }

    // 2. Extra optional filters
    if (assigneeId) {
      filter.assigneeId = parseInt(assigneeId);
    }
    if (status) {
      filter.status = status;
    }
    if (priority) {
      filter.priority = priority;
    }
    if (search) {
      filter.OR = [
        { title: { contains: search } },
        { description: { contains: search } },
      ];
    }

    const tasks = await prisma.task.findMany({
      where: filter,
      include: {
        project: {
          select: { id: true, name: true },
        },
        assignee: {
          select: { id: true, name: true, email: true, avatar: true },
        },
        creator: {
          select: { id: true, name: true, email: true, avatar: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    res.json(tasks);
  } catch (error) {
    console.error('getTasks error:', error);
    res.status(500).json({ error: 'Internal server error.' });
  }
};

const getTaskById = async (req, res) => {
  try {
    const taskId = parseInt(req.params.id);
    if (isNaN(taskId)) return res.status(400).json({ error: 'Invalid task ID.' });

    const task = await prisma.task.findUnique({
      where: { id: taskId },
      include: {
        project: {
          select: { id: true, name: true, ownerId: true },
        },
        assignee: {
          select: { id: true, name: true, email: true, avatar: true },
        },
        creator: {
          select: { id: true, name: true, email: true, avatar: true },
        },
        comments: {
          include: {
            user: {
              select: { id: true, name: true, email: true, avatar: true },
            },
          },
          orderBy: { createdAt: 'asc' },
        },
      },
    });

    if (!task) {
      return res.status(404).json({ error: 'Task not found.' });
    }

    // Verify membership
    if (req.user.systemRole !== 'ADMIN') {
      const isMember = await prisma.projectMember.findUnique({
        where: {
          projectId_userId: {
            projectId: task.projectId,
            userId: req.user.id,
          },
        },
      });
      if (!isMember && task.project.ownerId !== req.user.id) {
        return res.status(403).json({ error: 'Access denied. You do not belong to this project.' });
      }
    }

    res.json(task);
  } catch (error) {
    console.error('getTaskById error:', error);
    res.status(500).json({ error: 'Internal server error.' });
  }
};

const createTask = async (req, res) => {
  try {
    const { title, description, status, priority, dueDate, assigneeId, projectId } = req.body;
    const creatorId = req.user.id;

    if (!title || !projectId) {
      return res.status(400).json({ error: 'Task title and Project ID are required.' });
    }

    const pId = parseInt(projectId);

    // Validate Assignee is member of the project
    if (assigneeId) {
      const assId = parseInt(assigneeId);
      const isMember = await prisma.projectMember.findUnique({
        where: {
          projectId_userId: {
            projectId: pId,
            userId: assId,
          },
        },
      });
      if (!isMember) {
        // Check if assignee is project owner
        const project = await prisma.project.findUnique({
          where: { id: pId },
          select: { ownerId: true },
        });
        if (project && project.ownerId !== assId) {
          return res.status(400).json({ error: 'Assignee must be a member of the project.' });
        }
      }
    }

    const parsedDueDate = dueDate ? new Date(dueDate) : null;

    const newTask = await prisma.$transaction(async (tx) => {
      const task = await tx.task.create({
        data: {
          title,
          description,
          status: status || 'TODO',
          priority: priority || 'MEDIUM',
          dueDate: parsedDueDate,
          projectId: pId,
          assigneeId: assigneeId ? parseInt(assigneeId) : null,
          creatorId,
        },
        include: {
          assignee: {
            select: { id: true, name: true },
          },
        },
      });

      // Log activity
      const assigneeText = task.assignee ? `assigned to ${task.assignee.name}` : 'unassigned';
      await tx.activityLog.create({
        data: {
          projectId: pId,
          userId: creatorId,
          action: 'TASK_CREATED',
          details: `Created task "${title}" (${assigneeText})`,
        },
      });

      return task;
    });

    res.status(201).json(newTask);
  } catch (error) {
    console.error('createTask error:', error);
    res.status(500).json({ error: 'Internal server error.' });
  }
};

const updateTask = async (req, res) => {
  try {
    const taskId = parseInt(req.params.id);
    const { title, description, status, priority, dueDate, assigneeId } = req.body;
    const userId = req.user.id;

    if (isNaN(taskId)) return res.status(400).json({ error: 'Invalid task ID.' });

    // Fetch existing task
    const oldTask = await prisma.task.findUnique({
      where: { id: taskId },
      include: {
        assignee: { select: { name: true } },
      },
    });

    if (!oldTask) {
      return res.status(404).json({ error: 'Task not found.' });
    }

    // Validate Assignee is member of the project
    if (assigneeId) {
      const assId = parseInt(assigneeId);
      const isMember = await prisma.projectMember.findUnique({
        where: {
          projectId_userId: {
            projectId: oldTask.projectId,
            userId: assId,
          },
        },
      });
      if (!isMember) {
        const project = await prisma.project.findUnique({
          where: { id: oldTask.projectId },
          select: { ownerId: true },
        });
        if (project && project.ownerId !== assId) {
          return res.status(400).json({ error: 'Assignee must be a member of the project.' });
        }
      }
    }

    const parsedDueDate = dueDate !== undefined ? (dueDate ? new Date(dueDate) : null) : oldTask.dueDate;

    const updatedTask = await prisma.$transaction(async (tx) => {
      const task = await tx.task.update({
        where: { id: taskId },
        data: {
          title: title !== undefined ? title : oldTask.title,
          description: description !== undefined ? description : oldTask.description,
          status: status !== undefined ? status : oldTask.status,
          priority: priority !== undefined ? priority : oldTask.priority,
          dueDate: parsedDueDate,
          assigneeId: assigneeId !== undefined ? (assigneeId ? parseInt(assigneeId) : null) : oldTask.assigneeId,
        },
        include: {
          assignee: {
            select: { id: true, name: true, avatar: true },
          },
        },
      });

      // Construct activity log details based on what changed
      let logs = [];
      if (status && status !== oldTask.status) {
        logs.push(`Changed status of "${task.title}" from ${oldTask.status} to ${status}`);
      }
      if (assigneeId !== undefined) {
        const oldAssName = oldTask.assignee ? oldTask.assignee.name : 'unassigned';
        const newAssName = task.assignee ? task.assignee.name : 'unassigned';
        if (oldAssName !== newAssName) {
          logs.push(`Reassigned "${task.title}" from ${oldAssName} to ${newAssName}`);
        }
      }

      if (logs.length === 0) {
        logs.push(`Updated details of task "${task.title}"`);
      }

      for (const logDetails of logs) {
        await tx.activityLog.create({
          data: {
            projectId: task.projectId,
            userId,
            action: 'TASK_UPDATED',
            details: logDetails,
          },
        });
      }

      return task;
    });

    res.json(updatedTask);
  } catch (error) {
    console.error('updateTask error:', error);
    res.status(500).json({ error: 'Internal server error.' });
  }
};

const deleteTask = async (req, res) => {
  try {
    const taskId = parseInt(req.params.id);
    const userId = req.user.id;

    if (isNaN(taskId)) return res.status(400).json({ error: 'Invalid task ID.' });

    const task = await prisma.task.findUnique({
      where: { id: taskId },
      select: { title: true, projectId: true },
    });

    if (!task) {
      return res.status(404).json({ error: 'Task not found.' });
    }

    await prisma.$transaction(async (tx) => {
      await tx.task.delete({
        where: { id: taskId },
      });

      await tx.activityLog.create({
        data: {
          projectId: task.projectId,
          userId,
          action: 'TASK_DELETED',
          details: `Deleted task "${task.title}"`,
        },
      });
    });

    res.json({ message: `Task "${task.title}" has been deleted.` });
  } catch (error) {
    console.error('deleteTask error:', error);
    res.status(500).json({ error: 'Internal server error.' });
  }
};

const createComment = async (req, res) => {
  try {
    const taskId = parseInt(req.params.id);
    const { content } = req.body;
    const userId = req.user.id;

    if (isNaN(taskId)) return res.status(400).json({ error: 'Invalid task ID.' });
    if (!content) return res.status(400).json({ error: 'Comment content is required.' });

    const task = await prisma.task.findUnique({
      where: { id: taskId },
      select: { projectId: true, title: true },
    });

    if (!task) {
      return res.status(404).json({ error: 'Task not found.' });
    }

    const comment = await prisma.$transaction(async (tx) => {
      const newComment = await tx.comment.create({
        data: {
          content,
          taskId,
          userId,
        },
        include: {
          user: {
            select: { id: true, name: true, avatar: true },
          },
        },
      });

      await tx.activityLog.create({
        data: {
          projectId: task.projectId,
          userId,
          action: 'COMMENT_ADDED',
          details: `Commented on task "${task.title}"`,
        },
      });

      return newComment;
    });

    res.status(201).json(comment);
  } catch (error) {
    console.error('createComment error:', error);
    res.status(500).json({ error: 'Internal server error.' });
  }
};

module.exports = {
  getTasks,
  getTaskById,
  createTask,
  updateTask,
  deleteTask,
  createComment,
};
