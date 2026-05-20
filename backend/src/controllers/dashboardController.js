const prisma = require('../utils/db');

const getDashboardStats = async (req, res) => {
  try {
    const userId = req.user.id;
    const systemRole = req.user.systemRole;

    // Filter projects the user is authorized to see
    let projectFilter = {};
    if (systemRole !== 'ADMIN') {
      projectFilter = {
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

    // Fetch projects count
    const totalProjects = await prisma.project.count({
      where: projectFilter,
    });

    // Fetch tasks belonging to these projects
    const tasks = await prisma.task.findMany({
      where: {
        project: projectFilter,
      },
      select: {
        id: true,
        title: true,
        status: true,
        priority: true,
        dueDate: true,
        projectId: true,
        assigneeId: true,
        project: {
          select: { name: true },
        },
        assignee: {
          select: { name: true, avatar: true },
        },
      },
    });

    const now = new Date();
    
    // Group and calculate statistics in-memory
    const totalTasks = tasks.length;
    let completedTasks = 0;
    let overdueCount = 0;
    const overdueList = [];

    const statusCounts = {
      TODO: 0,
      IN_PROGRESS: 0,
      IN_REVIEW: 0,
      DONE: 0,
    };

    const priorityCounts = {
      LOW: 0,
      MEDIUM: 0,
      HIGH: 0,
      URGENT: 0,
    };

    tasks.forEach((task) => {
      // Status aggregation
      if (statusCounts[task.status] !== undefined) {
        statusCounts[task.status]++;
      } else {
        statusCounts[task.status] = 1;
      }

      if (task.status === 'DONE') {
        completedTasks++;
      }

      // Priority aggregation
      if (priorityCounts[task.priority] !== undefined) {
        priorityCounts[task.priority]++;
      } else {
        priorityCounts[task.priority] = 1;
      }

      // Overdue check
      if (task.status !== 'DONE' && task.dueDate) {
        const dueDateObj = new Date(task.dueDate);
        if (dueDateObj < now) {
          overdueCount++;
          overdueList.push(task);
        }
      }
    });

    // Calculate completion rate
    const completionRate = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

    // Fetch active members count in projects the user belongs to
    // We get distinct users from ProjectMember where project matches projectFilter
    let totalMembers = 0;
    if (systemRole === 'ADMIN') {
      totalMembers = await prisma.user.count();
    } else {
      const distinctMembers = await prisma.projectMember.findMany({
        where: {
          project: projectFilter,
        },
        select: {
          userId: true,
        },
        distinct: ['userId'],
      });
      totalMembers = distinctMembers.length;
    }

    // Fetch recent activity logs (last 10 logs)
    const recentActivity = await prisma.activityLog.findMany({
      where: {
        project: projectFilter,
      },
      include: {
        user: {
          select: { name: true, avatar: true },
        },
        project: {
          select: { name: true },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
      take: 10,
    });

    // Format stats response
    res.json({
      summary: {
        totalProjects,
        totalTasks,
        completedTasks,
        pendingTasks: totalTasks - completedTasks,
        overdueTasks: overdueCount,
        activeMembers: totalMembers,
        completionRate,
      },
      statusDistribution: Object.keys(statusCounts).map((key) => ({
        status: key,
        count: statusCounts[key],
      })),
      priorityDistribution: Object.keys(priorityCounts).map((key) => ({
        priority: key,
        count: priorityCounts[key],
      })),
      overdueTasksList: overdueList.slice(0, 5), // return top 5 overdue tasks
      recentActivity,
    });
  } catch (error) {
    console.error('getDashboardStats error:', error);
    res.status(500).json({ error: 'Internal server error.' });
  }
};

module.exports = {
  getDashboardStats,
};
