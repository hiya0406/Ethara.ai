const prisma = require('../utils/db');

const getProjects = async (req, res) => {
  try {
    const userId = req.user.id;
    const systemRole = req.user.systemRole;

    let projects;

    if (systemRole === 'ADMIN') {
      // System Admin can see all projects
      projects = await prisma.project.findMany({
        include: {
          owner: {
            select: { id: true, name: true, email: true, avatar: true },
          },
          members: {
            include: {
              user: {
                select: { id: true, name: true, email: true, avatar: true },
              },
            },
          },
          _count: {
            select: { tasks: true },
          },
        },
        orderBy: { createdAt: 'desc' },
      });
    } else {
      // Members see projects they own or are members of
      projects = await prisma.project.findMany({
        where: {
          OR: [
            { ownerId: userId },
            {
              members: {
                some: { userId: userId },
              },
            },
          ],
        },
        include: {
          owner: {
            select: { id: true, name: true, email: true, avatar: true },
          },
          members: {
            include: {
              user: {
                select: { id: true, name: true, email: true, avatar: true },
              },
            },
          },
          _count: {
            select: { tasks: true },
          },
        },
        orderBy: { createdAt: 'desc' },
      });
    }

    res.json(projects);
  } catch (error) {
    console.error('getProjects error:', error);
    res.status(500).json({ error: 'Internal server error.' });
  }
};

const getProjectById = async (req, res) => {
  try {
    const projectId = parseInt(req.params.id);
    if (isNaN(projectId)) {
      return res.status(400).json({ error: 'Invalid project ID.' });
    }

    const userId = req.user.id;
    const systemRole = req.user.systemRole;

    // Fetch the project and nested objects
    const project = await prisma.project.findUnique({
      where: { id: projectId },
      include: {
        owner: {
          select: { id: true, name: true, email: true, avatar: true },
        },
        members: {
          include: {
            user: {
              select: { id: true, name: true, email: true, avatar: true },
            },
          },
        },
        tasks: {
          include: {
            assignee: {
              select: { id: true, name: true, email: true, avatar: true },
            },
            creator: {
              select: { id: true, name: true, email: true, avatar: true },
            },
          },
          orderBy: { createdAt: 'desc' },
        },
      },
    });

    if (!project) {
      return res.status(404).json({ error: 'Project not found.' });
    }

    // Check authorization: must be system admin, project owner, or project member
    const isMember = project.members.some((m) => m.userId === userId);
    const isOwner = project.ownerId === userId;

    if (systemRole !== 'ADMIN' && !isOwner && !isMember) {
      return res.status(403).json({ error: 'Access denied. You are not a member of this project.' });
    }

    // Determine user role in this project context
    let projectRole = 'MEMBER';
    if (isOwner || systemRole === 'ADMIN') {
      projectRole = 'ADMIN';
    } else {
      const membership = project.members.find((m) => m.userId === userId);
      if (membership) {
        projectRole = membership.role;
      }
    }

    res.json({ ...project, userProjectRole: projectRole });
  } catch (error) {
    console.error('getProjectById error:', error);
    res.status(500).json({ error: 'Internal server error.' });
  }
};

const createProject = async (req, res) => {
  try {
    const { name, description } = req.body;
    const userId = req.user.id;

    if (!name) {
      return res.status(400).json({ error: 'Project name is required.' });
    }

    // Run in transaction to create project, add owner to project membership, and log activity
    const newProject = await prisma.$transaction(async (tx) => {
      const project = await tx.project.create({
        data: {
          name,
          description,
          ownerId: userId,
        },
      });

      // Owner becomes an ADMIN member of the project
      await tx.projectMember.create({
        data: {
          projectId: project.id,
          userId: userId,
          role: 'ADMIN',
        },
      });

      // Log activity
      await tx.activityLog.create({
        data: {
          projectId: project.id,
          userId: userId,
          action: 'PROJECT_CREATED',
          details: `Created project "${name}"`,
        },
      });

      return project;
    });

    res.status(201).json(newProject);
  } catch (error) {
    console.error('createProject error:', error);
    res.status(500).json({ error: 'Internal server error.' });
  }
};

const updateProject = async (req, res) => {
  try {
    const projectId = parseInt(req.params.id);
    const { name, description } = req.body;
    const userId = req.user.id;

    if (!name) {
      return res.status(400).json({ error: 'Project name is required.' });
    }

    const updatedProject = await prisma.$transaction(async (tx) => {
      const project = await tx.project.update({
        where: { id: projectId },
        data: { name, description },
      });

      await tx.activityLog.create({
        data: {
          projectId,
          userId,
          action: 'PROJECT_UPDATED',
          details: `Updated project settings`,
        },
      });

      return project;
    });

    res.json(updatedProject);
  } catch (error) {
    console.error('updateProject error:', error);
    res.status(500).json({ error: 'Internal server error.' });
  }
};

const deleteProject = async (req, res) => {
  try {
    const projectId = parseInt(req.params.id);
    const userId = req.user.id;

    // Check project ownership for non-system admins
    const project = await prisma.project.findUnique({
      where: { id: projectId },
      select: { ownerId: true, name: true },
    });

    if (!project) {
      return res.status(404).json({ error: 'Project not found.' });
    }

    if (req.user.systemRole !== 'ADMIN' && project.ownerId !== userId) {
      return res.status(403).json({ error: 'Only the project creator can delete the project.' });
    }

    await prisma.project.delete({
      where: { id: projectId },
    });

    res.json({ message: `Project "${project.name}" has been deleted.` });
  } catch (error) {
    console.error('deleteProject error:', error);
    res.status(500).json({ error: 'Internal server error.' });
  }
};

const addProjectMember = async (req, res) => {
  try {
    const projectId = parseInt(req.params.id);
    const { email, role } = req.body;
    const requesterId = req.user.id;

    if (!email) {
      return res.status(400).json({ error: 'Email address is required.' });
    }

    const userToInvite = await prisma.user.findUnique({
      where: { email: email.toLowerCase() },
      select: { id: true, name: true },
    });

    if (!userToInvite) {
      return res.status(404).json({ error: `User with email ${email} not found. They must sign up first.` });
    }

    const existingMember = await prisma.projectMember.findUnique({
      where: {
        projectId_userId: {
          projectId,
          userId: userToInvite.id,
        },
      },
    });

    if (existingMember) {
      return res.status(400).json({ error: 'User is already a member of this project.' });
    }

    const targetRole = role === 'ADMIN' ? 'ADMIN' : 'MEMBER';

    const newMember = await prisma.$transaction(async (tx) => {
      const member = await tx.projectMember.create({
        data: {
          projectId,
          userId: userToInvite.id,
          role: targetRole,
        },
        include: {
          user: {
            select: { id: true, name: true, email: true, avatar: true },
          },
        },
      });

      await tx.activityLog.create({
        data: {
          projectId,
          userId: requesterId,
          action: 'MEMBER_ADDED',
          details: `Added ${userToInvite.name} to the project as a ${targetRole}`,
        },
      });

      return member;
    });

    res.status(201).json(newMember);
  } catch (error) {
    console.error('addProjectMember error:', error);
    res.status(500).json({ error: 'Internal server error.' });
  }
};

const removeProjectMember = async (req, res) => {
  try {
    const projectId = parseInt(req.params.id);
    const targetUserId = parseInt(req.params.userId);
    const requesterId = req.user.id;

    if (isNaN(targetUserId)) {
      return res.status(400).json({ error: 'Invalid user ID.' });
    }

    // Verify target member exists
    const memberRecord = await prisma.projectMember.findUnique({
      where: {
        projectId_userId: {
          projectId,
          userId: targetUserId,
        },
      },
      include: {
        user: { select: { name: true } },
      },
    });

    if (!memberRecord) {
      return res.status(404).json({ error: 'User is not a member of this project.' });
    }

    // Check project ownership
    const project = await prisma.project.findUnique({
      where: { id: projectId },
      select: { ownerId: true },
    });

    // Owner cannot be removed from their own project
    if (project.ownerId === targetUserId) {
      return res.status(400).json({ error: 'The project owner cannot be removed.' });
    }

    await prisma.$transaction(async (tx) => {
      // Remove membership
      await tx.projectMember.delete({
        where: {
          projectId_userId: {
            projectId,
            userId: targetUserId,
          },
        },
      });

      // Nullify assignees on tasks in this project
      await tx.task.updateMany({
        where: {
          projectId,
          assigneeId: targetUserId,
        },
        data: {
          assigneeId: null,
        },
      });

      // Log activity
      await tx.activityLog.create({
        data: {
          projectId,
          userId: requesterId,
          action: 'MEMBER_REMOVED',
          details: `Removed ${memberRecord.user.name} from the project`,
        },
      });
    });

    res.json({ message: 'Member successfully removed.' });
  } catch (error) {
    console.error('removeProjectMember error:', error);
    res.status(500).json({ error: 'Internal server error.' });
  }
};

module.exports = {
  getProjects,
  getProjectById,
  createProject,
  updateProject,
  deleteProject,
  addProjectMember,
  removeProjectMember,
};
