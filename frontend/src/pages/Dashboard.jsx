import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { 
  FolderKanban, 
  CheckCircle2, 
  AlertTriangle, 
  Users, 
  Activity, 
  Calendar, 
  ArrowRight,
  TrendingUp
} from 'lucide-react';
import { 
  ResponsiveContainer, 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  Tooltip, 
  PieChart, 
  Pie, 
  Cell, 
  Legend 
} from 'recharts';

const PRIORITY_COLORS = {
  LOW: '#10b981',
  MEDIUM: '#f59e0b',
  HIGH: '#f97316',
  URGENT: '#ef4444'
};

const STATUS_COLORS = {
  TODO: '#9ca3af',
  IN_PROGRESS: '#06b6d4',
  IN_REVIEW: '#8b5cf6',
  DONE: '#10b981'
};

const Dashboard = () => {
  const { authenticatedFetch } = useAuth();
  const navigate = useNavigate();
  
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchDashboardStats();
  }, []);

  const fetchDashboardStats = async () => {
    setLoading(true);
    try {
      const res = await authenticatedFetch('/api/dashboard/stats');
      if (res.ok) {
        const data = await res.json();
        setStats(data);
      } else {
        setError('Failed to fetch dashboard metrics.');
      }
    } catch (err) {
      setError(err.message || 'An error occurred.');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="dashboard-loading" style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', flexGrow: 1, height: '60vh' }}>
        <p className="loading-text" style={{ fontSize: '1.2rem', color: 'var(--text-secondary)' }}>Analyzing workspaces & drawing statistics...</p>
      </div>
    );
  }

  if (error || !stats) {
    return (
      <div className="dashboard-error" style={{ padding: '24px', color: 'var(--danger)' }}>
        <h3>Error Loading Dashboard</h3>
        <p>{error || 'No statistics available.'}</p>
        <button onClick={fetchDashboardStats} className="btn btn-secondary" style={{ marginTop: '16px' }}>Retry</button>
      </div>
    );
  }

  const { summary, statusDistribution, priorityDistribution, overdueTasksList, recentActivity } = stats;

  // Format charts data
  const statusData = statusDistribution.map(item => ({
    name: item.status.replace('_', ' '),
    value: item.count,
    color: STATUS_COLORS[item.status] || '#8b5cf6'
  }));

  const priorityData = priorityDistribution.map(item => ({
    name: item.priority,
    value: item.count,
    color: PRIORITY_COLORS[item.priority] || '#8b5cf6'
  })).filter(item => item.value > 0);

  const formatTimeAgo = (dateStr) => {
    const seconds = Math.floor((new Date() - new Date(dateStr)) / 1000);
    let interval = Math.floor(seconds / 31536000);
    if (interval >= 1) return `${interval}y ago`;
    interval = Math.floor(seconds / 2592000);
    if (interval >= 1) return `${interval}mo ago`;
    interval = Math.floor(seconds / 86400);
    if (interval >= 1) return `${interval}d ago`;
    interval = Math.floor(seconds / 3600);
    if (interval >= 1) return `${interval}h ago`;
    interval = Math.floor(seconds / 60);
    if (interval >= 1) return `${interval}m ago`;
    return 'Just now';
  };

  return (
    <div className="dashboard-page animate-fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '32px' }}>
      
      {/* Stat Cards Grid */}
      <section className="grid-4">
        
        {/* Total Projects */}
        <div className="card glass card-hover stat-card" style={{ display: 'flex', gap: '20px', alignItems: 'center' }}>
          <div className="stat-icon-wrapper" style={{ padding: '12px', borderRadius: '12px', background: 'rgba(6, 182, 212, 0.1)', color: 'var(--secondary)' }}>
            <FolderKanban size={24} />
          </div>
          <div>
            <span className="stat-label" style={{ display: 'block', fontSize: '0.875rem', color: 'var(--text-secondary)', marginBottom: '4px' }}>Active Projects</span>
            <span className="stat-value" style={{ fontSize: '1.75rem', fontWeight: 700 }}>{summary.totalProjects}</span>
          </div>
        </div>

        {/* Tasks Completed */}
        <div className="card glass card-hover stat-card" style={{ display: 'flex', gap: '20px', alignItems: 'center' }}>
          <div className="stat-icon-wrapper" style={{ padding: '12px', borderRadius: '12px', background: 'rgba(16, 185, 129, 0.1)', color: 'var(--success)' }}>
            <CheckCircle2 size={24} />
          </div>
          <div>
            <span className="stat-label" style={{ display: 'block', fontSize: '0.875rem', color: 'var(--text-secondary)', marginBottom: '4px' }}>Completed Tasks</span>
            <span className="stat-value" style={{ fontSize: '1.75rem', fontWeight: 700 }}>
              {summary.completedTasks} <span style={{ fontSize: '1rem', fontWeight: 400, color: 'var(--text-muted)' }}>/ {summary.totalTasks}</span>
            </span>
          </div>
        </div>

        {/* Overdue Tasks */}
        <div className="card glass card-hover stat-card" style={{ 
          display: 'flex', 
          gap: '20px', 
          alignItems: 'center',
          border: summary.overdueTasks > 0 ? '1px solid rgba(239, 68, 68, 0.3)' : '1px solid var(--border)'
        }}>
          <div className="stat-icon-wrapper" style={{ 
            padding: '12px', 
            borderRadius: '12px', 
            background: summary.overdueTasks > 0 ? 'rgba(239, 68, 68, 0.1)' : 'rgba(245, 158, 11, 0.1)', 
            color: summary.overdueTasks > 0 ? 'var(--danger)' : 'var(--warning)' 
          }}>
            <AlertTriangle size={24} />
          </div>
          <div>
            <span className="stat-label" style={{ display: 'block', fontSize: '0.875rem', color: 'var(--text-secondary)', marginBottom: '4px' }}>Overdue Tasks</span>
            <span className="stat-value" style={{ fontSize: '1.75rem', fontWeight: 700, color: summary.overdueTasks > 0 ? 'var(--danger)' : 'var(--text-primary)' }}>
              {summary.overdueTasks}
            </span>
          </div>
        </div>

        {/* Active Collaborators */}
        <div className="card glass card-hover stat-card" style={{ display: 'flex', gap: '20px', alignItems: 'center' }}>
          <div className="stat-icon-wrapper" style={{ padding: '12px', borderRadius: '12px', background: 'rgba(139, 92, 246, 0.1)', color: 'var(--primary)' }}>
            <Users size={24} />
          </div>
          <div>
            <span className="stat-label" style={{ display: 'block', fontSize: '0.875rem', color: 'var(--text-secondary)', marginBottom: '4px' }}>Collaborators</span>
            <span className="stat-value" style={{ fontSize: '1.75rem', fontWeight: 700 }}>{summary.activeMembers}</span>
          </div>
        </div>

      </section>

      {/* Completion Meter */}
      <section className="card glass completion-progress-banner" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '20px' }}>
        <div style={{ display: 'flex', gap: '16px', alignItems: 'center' }}>
          <TrendingUp size={24} style={{ color: 'var(--secondary)' }} />
          <div>
            <h3 style={{ fontSize: '1.1rem', marginBottom: '2px' }}>Project Delivery Rate</h3>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>Your overall task completion percentage across active boards</p>
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px', flexGrow: 1, maxWidth: '500px' }}>
          <div className="progress-track" style={{ width: '100%', height: '10px', background: 'var(--bg-input)', borderRadius: '5px', overflow: 'hidden' }}>
            <div className="progress-fill" style={{ width: `${summary.completionRate}%`, height: '100%', background: 'linear-gradient(90deg, var(--primary) 0%, var(--secondary) 100%)', borderRadius: '5px', transition: 'width 0.8s ease-out' }}></div>
          </div>
          <span style={{ fontSize: '1.25rem', fontWeight: 700, minWidth: '50px' }}>{summary.completionRate}%</span>
        </div>
      </section>

      {/* Analytics Charts Grid */}
      <section className="grid-2">
        
        {/* Status Chart */}
        <div className="card glass chart-card" style={{ minHeight: '340px', display: 'flex', flexDirection: 'column' }}>
          <h3 style={{ fontSize: '1.1rem', marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Activity size={18} style={{ color: 'var(--secondary)' }} /> Tasks by Lifecycle Status
          </h3>
          <div style={{ flexGrow: 1, minHeight: '260px' }}>
            {summary.totalTasks === 0 ? (
              <div style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)' }}>No task distributions yet.</div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={statusData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <XAxis dataKey="name" stroke="var(--text-muted)" fontSize={11} tickLine={false} />
                  <YAxis stroke="var(--text-muted)" fontSize={11} tickLine={false} allowDecimals={false} />
                  <Tooltip 
                    contentStyle={{ backgroundColor: 'var(--bg-sidebar)', border: '1px solid var(--border)', borderRadius: '8px' }}
                    labelStyle={{ color: 'var(--text-primary)', fontWeight: 600 }}
                  />
                  <Bar dataKey="value" radius={[4, 4, 0, 0]}>
                    {statusData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Priority Chart */}
        <div className="card glass chart-card" style={{ minHeight: '340px', display: 'flex', flexDirection: 'column' }}>
          <h3 style={{ fontSize: '1.1rem', marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <AlertTriangle size={18} style={{ color: 'var(--primary)' }} /> Task Priorities Distribution
          </h3>
          <div style={{ flexGrow: 1, minHeight: '260px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            {priorityData.length === 0 ? (
              <div style={{ color: 'var(--text-muted)' }}>No task distributions yet.</div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={priorityData}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={80}
                    paddingAngle={4}
                    dataKey="value"
                  >
                    {priorityData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip 
                    contentStyle={{ backgroundColor: 'var(--bg-sidebar)', border: '1px solid var(--border)', borderRadius: '8px' }}
                  />
                  <Legend iconType="circle" fontSize={12} formatter={(value) => <span style={{ color: 'var(--text-secondary)' }}>{value}</span>} />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

      </section>

      {/* Overdue and Recent Activity List */}
      <section className="grid-2" style={{ alignItems: 'start' }}>
        
        {/* Overdue Tasks List */}
        <div className="card glass list-panel" style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h3 style={{ fontSize: '1.1rem', display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--danger)' }}>
              <AlertTriangle size={18} /> Urgent Overdue Tasks
            </h3>
            <span style={{ fontSize: '0.8rem', background: 'rgba(239, 68, 68, 0.1)', color: 'var(--danger)', padding: '2px 8px', borderRadius: '10px', fontWeight: 600 }}>
              {summary.overdueTasks} Total
            </span>
          </div>

          <div className="overdue-tasks-list" style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {overdueTasksList.length === 0 ? (
              <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', fontStyle: 'italic', padding: '12px 0' }}>Great job! No overdue tasks at the moment.</p>
            ) : (
              overdueTasksList.map(task => (
                <div 
                  key={task.id} 
                  className="overdue-item-row"
                  onClick={() => navigate(`/projects/${task.projectId}`)}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    padding: '14px',
                    borderRadius: 'var(--border-radius)',
                    backgroundColor: 'var(--bg-input)',
                    borderLeft: '4px solid var(--danger)',
                    cursor: 'pointer',
                    transition: 'var(--transition)'
                  }}
                >
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                    <span style={{ fontWeight: 600, fontSize: '0.95rem' }}>{task.title}</span>
                    <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Project: {task.project.name}</span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '4px' }}>
                      <span className="badge badge-urgent" style={{ fontSize: '0.65rem' }}>{task.priority}</span>
                      <span style={{ fontSize: '0.75rem', color: 'var(--danger)', display: 'flex', alignItems: 'center', gap: '4px' }}>
                        <Calendar size={12} /> {new Date(task.dueDate).toLocaleDateString([], { month: 'short', day: 'numeric' })}
                      </span>
                    </div>
                    <ArrowRight size={16} className="arrow-hover" style={{ color: 'var(--text-muted)' }} />
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Activity Logs Panel */}
        <div className="card glass list-panel" style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          <h3 style={{ fontSize: '1.1rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Activity size={18} style={{ color: 'var(--secondary)' }} /> Team Activity Stream
          </h3>

          <div className="activity-logs-list" style={{ display: 'flex', flexDirection: 'column', gap: '16px', maxHeight: '360px', overflowY: 'auto', paddingRight: '4px' }}>
            {recentActivity.length === 0 ? (
              <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', fontStyle: 'italic', padding: '12px 0' }}>No activity logged in your projects yet.</p>
            ) : (
              recentActivity.map(log => (
                <div key={log.id} style={{ display: 'flex', gap: '12px', alignItems: 'start' }}>
                  <img src={log.user.avatar} className="log-user-avatar" style={{ width: '28px', height: '28px', borderRadius: '50%', marginTop: '2px' }} />
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '2px', flexGrow: 1 }}>
                    <div style={{ fontSize: '0.9rem', lineHeight: '1.3' }}>
                      <span style={{ fontWeight: 600 }}>{log.user.name}</span>{' '}
                      <span style={{ color: 'var(--text-secondary)' }}>{log.details}</span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '2px' }}>
                      <span>Project: {log.project.name}</span>
                      <span>{formatTimeAgo(log.createdAt)}</span>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

      </section>

    </div>
  );
};

export default Dashboard;
