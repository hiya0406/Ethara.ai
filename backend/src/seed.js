const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Starting Database Seeding...');

  // 1. Create or update Admin User
  const adminPasswordHash = await bcrypt.hash('Admin@123', 10);
  const adminUser = await prisma.user.upsert({
    where: { email: 'admin@demo.com' },
    update: {
      password: adminPasswordHash,
      name: 'Admin User',
      systemRole: 'ADMIN',
      avatar: 'https://api.dicebear.com/7.x/bottts/svg?seed=Admin&backgroundColor=c0aede'
    },
    create: {
      email: 'admin@demo.com',
      password: adminPasswordHash,
      name: 'Admin User',
      systemRole: 'ADMIN',
      avatar: 'https://api.dicebear.com/7.x/bottts/svg?seed=Admin&backgroundColor=c0aede'
    }
  });
  console.log('✅ Admin user created/updated:', adminUser.email);

  // 2. Create or update Member User
  const memberPasswordHash = await bcrypt.hash('Member@123', 10);
  const memberUser = await prisma.user.upsert({
    where: { email: 'member@demo.com' },
    update: {
      password: memberPasswordHash,
      name: 'Member User',
      systemRole: 'MEMBER',
      avatar: 'https://api.dicebear.com/7.x/bottts/svg?seed=Member&backgroundColor=b6e3f4'
    },
    create: {
      email: 'member@demo.com',
      password: memberPasswordHash,
      name: 'Member User',
      systemRole: 'MEMBER',
      avatar: 'https://api.dicebear.com/7.x/bottts/svg?seed=Member&backgroundColor=b6e3f4'
    }
  });
  console.log('✅ Member user created/updated:', memberUser.email);

  // 3. Create Demo Project
  // We'll search if Demo Project exists for this admin
  let project = await prisma.project.findFirst({
    where: { name: 'Demo Project', ownerId: adminUser.id }
  });

  if (!project) {
    project = await prisma.project.create({
      data: {
        name: 'Demo Project',
        description: 'A pre-configured workspace loaded with tasks for demonstrating the Kanban and dashboard views.',
        ownerId: adminUser.id,
        members: {
          create: [
            { userId: adminUser.id, role: 'ADMIN' },
            { userId: memberUser.id, role: 'MEMBER' }
          ]
        }
      }
    });
    console.log('✅ Demo Project created with ID:', project.id);
  } else {
    console.log('ℹ️ Demo Project already exists, ID:', project.id);
    
    // Ensure membership records are present
    await prisma.projectMember.upsert({
      where: { projectId_userId: { projectId: project.id, userId: adminUser.id } },
      update: { role: 'ADMIN' },
      create: { projectId: project.id, userId: adminUser.id, role: 'ADMIN' }
    });
    await prisma.projectMember.upsert({
      where: { projectId_userId: { projectId: project.id, userId: memberUser.id } },
      update: { role: 'MEMBER' },
      create: { projectId: project.id, userId: memberUser.id, role: 'MEMBER' }
    });
    console.log('✅ Memberships verified for Demo Project');
  }

  // 4. Create 3 Tasks: TODO, IN_PROGRESS, DONE assigned to the member
  const taskCount = await prisma.task.count({ where: { projectId: project.id } });

  if (taskCount === 0) {
    // Tomorrow for due date
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);

    // TODO Task
    await prisma.task.create({
      data: {
        title: 'Review System Design',
        description: 'Read the architecture specifications and list API routing boundaries.',
        status: 'TODO',
        priority: 'LOW',
        dueDate: tomorrow,
        projectId: project.id,
        assigneeId: memberUser.id,
        creatorId: adminUser.id
      }
    });

    // IN_PROGRESS Task
    await prisma.task.create({
      data: {
        title: 'Implement Database Migrations',
        description: 'Push new models schemas and generate Prisma client mappings.',
        status: 'IN_PROGRESS',
        priority: 'HIGH',
        dueDate: tomorrow,
        projectId: project.id,
        assigneeId: memberUser.id,
        creatorId: adminUser.id
      }
    });

    // DONE Task
    await prisma.task.create({
      data: {
        title: 'Establish Authentication Middleware',
        description: 'Write auth verify checks and dynamic route protection systems.',
        status: 'DONE',
        priority: 'URGENT',
        dueDate: tomorrow,
        projectId: project.id,
        assigneeId: memberUser.id,
        creatorId: adminUser.id
      }
    });
    console.log('✅ 3 tasks (TODO, IN_PROGRESS, DONE) added to project.');
  } else {
    console.log('ℹ️ Project tasks already exist, skipping task creation.');
  }

  console.log('🎉 Database seeding complete!');
}

main()
  .catch((e) => {
    console.error('❌ Error during seeding:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
