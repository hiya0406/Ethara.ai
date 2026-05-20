# 🚀 Team Task Manager

[![Railway Deploy](https://img.shields.io/badge/Railway-Live%20Demo-blueviolet?style=for-the-badge&logo=railway)](https://your-frontend-deployment-url-here.up.railway.app)
[![GitHub Repository](https://img.shields.io/badge/GitHub-Repository-black?style=for-the-badge&logo=github)](https://github.com/your-username/team-task-manager)

A premium, responsive, and robust **Team Task Manager** built to handle project workspaces, collaborative Kanban boards, detailed task discussions, real-time activity tracking, and comprehensive statistical charts. Designed with a sleek dark glassmorphism aesthetic.

---

## 📊 Tech Stack

| Component | Technology | Description |
| :--- | :--- | :--- |
| **Backend** | Node.js, Express.js | REST APIs, JWT authentication, and RBAC middleware. |
| **Frontend** | React (Vite), Vanilla CSS | Responsive layouts, charts via Recharts, and custom animations. |
| **Database** | SQLite (Local) / PostgreSQL (Railway) | Prisma ORM mapping relational models. |
| **Deployment** | Docker, Nginx, Railway | Configured with Dockerfiles and railway.toml for container builds. |

---

## 🏃 Local Setup

Follow these **exactly 6 commands** to get the entire project up and running locally:

```bash
# 1. Install backend dependencies
cd backend && npm install --legacy-peer-deps

# 2. Push database schema (creates SQLite dev.db file)
npx prisma db push

# 3. Seed default demo data (admin, member, tasks)
node src/seed.js

# 4. Start the backend API server (runs on port 5000)
npm start

# 5. Install frontend dependencies (in another terminal)
cd ../frontend && npm install --legacy-peer-deps

# 6. Start the frontend Vite dev client (runs on port 5173)
npm run dev
```

*Note: Access the web dashboard at `http://localhost:5173` and log in with the demo credentials below.*

---

## 🔑 Demo Credentials

- **Admin Account**:
  - **Email**: `admin@demo.com`
  - **Password**: `Admin@123`
- **Member Account**:
  - **Email**: `member@demo.com`
  - **Password**: `Member@123`

---

## 📡 API Endpoints

| Method | Route | Auth | Description |
| :--- | :--- | :---: | :--- |
| **POST** | `/api/auth/signup` | No | Create a user account (Default role: MEMBER) |
| **POST** | `/api/auth/login` | No | Validate credentials and return JWT session token |
| **GET** | `/api/auth/me` | Yes | Fetch details of the currently logged in user |
| **GET** | `/api/projects` | Yes | List workspaces user belongs to |
| **POST** | `/api/projects` | Yes | Create a new project workspace |
| **GET** | `/api/projects/:id` | Yes | Fetch project board details (members, tasks) |
| **DELETE** | `/api/projects/:id` | Yes | Delete a project workspace (Owner only) |
| **POST** | `/api/projects/:id/members` | Yes | Invite a user to a workspace |
| **DELETE** | `/api/projects/:id/members/:userId` | Yes | Remove a user from a workspace (Admin/Owner only) |
| **GET** | `/api/tasks` | Yes | Search, filter, and sort tasks globally |
| **POST** | `/api/tasks` | Yes | Create a task in a project |
| **PUT** | `/api/tasks/:id` | Yes | Update task status, assignee, priority, or details |
| **DELETE** | `/api/tasks/:id` | Yes | Remove a task from a project (Project Admin/Owner only) |
| **GET** | `/api/tasks/:taskId/comments` | Yes | Retrieve comments on a task |
| **POST** | `/api/tasks/:taskId/comments` | Yes | Add comments to a task |
| **GET** | `/api/dashboard/stats` | Yes | Get project analytics, status/priority charts, and activity logs |
| **GET** | `/api/users/search` | Yes | Search users by email for project invitations |
| **GET** | `/api/health` | No | Service health check |

---

## 📸 Screenshots

*Below is a visual preview of the dark glassmorphism workspaces (Replace placeholders with actual project screenshots):*

- **Dashboard**:
  *`[Insert Dashboard Analytics Screenshot Here]`*
- **Kanban Board**:
  *`[Insert Project Kanban Board Screenshot Here]`*
- **Task Search**:
  *`[Insert Task central multi-filter Screenshot Here]`*

---

## 🎥 Demo Video

Watch the walkthrough demonstrating the project structure, user creation, and task management:
[👉 Click Here to Watch the Demo Video Placeholder 👈](https://youtube.com/your-demo-video-link-here)
