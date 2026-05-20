import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Search, Filter, Calendar, Folder, ArrowUpRight, ArrowDownAZ, CheckCircle } from 'lucide-react';

const Tasks = () => {
  const { authenticatedFetch } = useAuth();
  const navigate = useNavigate();

  const [tasks, setTasks] = useState([]);
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Filters State
  const [search, setSearch] = useState('');
  const [projectId, setProjectId] = useState('');
  const [status, setStatus] = useState('');
  const [priority, setPriority] = useState('');
  const [sortBy, setSortBy] = useState('dueDateAsc'); // dueDateAsc, dueDateDesc, createdDesc

  useEffect(() => {
    fetchProjects();
  }, []);

  useEffect(() => {
    fetchTasks();
  }, [search, projectId, status, priority, sortBy]);

  const fetchProjects = async () => {
    try {
      const res = await authenticatedFetch('/api/projects');
      if (res.ok) {
        const data = await res.json();
        setProjects(data);
      }
    } catch (err) {
      console.error('Error fetching filter projects:', err);
    }
  };

  const fetchTasks = async () => {
    setLoading(true);
    try {
      let queryParams = new URLSearchParams();
      if (search) queryParams.append('search', search);
      if (projectId) queryParams.append('projectId', projectId);
      if (status) queryParams.append('status', status);
      if (priority) queryParams.append('priority', priority);

      const res = await authenticatedFetch(`/api/tasks?${queryParams.toString()}`);
      if (res.ok) {
        let data = await res.json();
        
        // Handle client-side sorting based on state
        if (sortBy === 'dueDateAsc') {
          data.sort((a, b) => {
            if (!a.dueDate) return 1;
            if (!b.dueDate) return -1;
            return new Date(a.dueDate) - new Date(b.dueDate);
          });
        } else if (sortBy === 'dueDateDesc') {
          data.sort((a, b) => {
            if (!a.dueDate) return 1;
            if (!b.dueDate) return -1;
            return new Date(b.dueDate) - new Date(a.dueDate);
          });
        } else if (sortBy === 'createdDesc') {
          data.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
        }

        setTasks(data);
      } else {
        setError('Failed to fetch tasks.');
      }
    } catch (err) {
      setError(err.message || 'An error occurred.');
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return 'No due date';
    const date = new Date(dateStr);
    return date.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
  };

  const isOverdue = (dueDate, status) => {
    if (!dueDate || status === 'DONE') return false;
    return new Date(dueDate) < new Date();
  };

  return (
    <div className="tasks-page animate-fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '28px' }}>
      
      {/* Header */}
      <div>
        <h2 style={{ fontSize: '1.6rem', fontWeight: 700, marginBottom: '4px' }}>Task Central</h2>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>Scrutinize, search, and sort all your assigned and team tasks across projects</p>
      </div>

      {/* Filter Toolbar */}
      <section className="card glass filter-toolbar" style={{
        padding: '20px',
        borderRadius: 'var(--border-radius-lg)',
        display: 'flex',
        flexWrap: 'wrap',
        gap: '16px',
        alignItems: 'center'
      }}>
        {/* Search */}
        <div style={{ position: 'relative', flexGrow: 1, minWidth: '200px' }}>
          <Search size={18} style={{ position: 'absolute', left: '16px', top: '13px', color: 'var(--text-muted)' }} />
          <input
            type="text"
            className="form-control"
            placeholder="Search by task title or description..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{ paddingLeft: '44px' }}
          />
        </div>

        {/* Project Filter */}
        <div style={{ minWidth: '150px' }}>
          <select
            className="form-control"
            value={projectId}
            onChange={(e) => setProjectId(e.target.value)}
          >
            <option value="">All Projects</option>
            {projects.map(p => (
              <option key={p.id} value={p.id}>{p.name}</option>
            ))}
          </select>
        </div>

        {/* Status Filter */}
        <div style={{ minWidth: '130px' }}>
          <select
            className="form-control"
            value={status}
            onChange={(e) => setStatus(e.target.value)}
          >
            <option value="">All Statuses</option>
            <option value="TODO">To Do</option>
            <option value="IN_PROGRESS">In Progress</option>
            <option value="IN_REVIEW">In Review</option>
            <option value="DONE">Completed</option>
          </select>
        </div>

        {/* Priority Filter */}
        <div style={{ minWidth: '130px' }}>
          <select
            className="form-control"
            value={priority}
            onChange={(e) => setPriority(e.target.value)}
          >
            <option value="">All Priorities</option>
            <option value="LOW">Low</option>
            <option value="MEDIUM">Medium</option>
            <option value="HIGH">High</option>
            <option value="URGENT">Urgent</option>
          </select>
        </div>

        {/* Sort Filter */}
        <div style={{ minWidth: '150px' }}>
          <select
            className="form-control"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
          >
            <option value="dueDateAsc">Due Date: Soonest</option>
            <option value="dueDateDesc">Due Date: Latest</option>
            <option value="createdDesc">Created: Newest</option>
          </select>
        </div>
      </section>

      {/* Task List Grid/Table */}
      {error && <div style={{ color: 'var(--danger)' }}>{error}</div>}

      {loading ? (
        <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '30vh' }}>
          <p className="loading-text" style={{ fontSize: '1rem', color: 'var(--text-secondary)' }}>Filtering tasks...</p>
        </div>
      ) : tasks.length === 0 ? (
        <div className="card glass" style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          textAlign: 'center',
          padding: '48px',
          color: 'var(--text-secondary)'
        }}>
          <CheckCircle size={32} style={{ color: 'var(--text-muted)', marginBottom: '16px' }} />
          <h3>No tasks found</h3>
          <p style={{ fontSize: '0.875rem', marginTop: '6px' }}>Try broadening your search keywords or switching filters.</p>
        </div>
      ) : (
        <div className="card glass" style={{ padding: 0, overflowHidden: true, borderRadius: 'var(--border-radius-lg)' }}>
          <div style={{ overflowX: 'auto' }}>
            <table className="tasks-table" style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--border)', backgroundColor: 'rgba(255,255,255,0.01)' }}>
                  <th style={{ padding: '16px 20px', fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-secondary)', textTransform: 'uppercase' }}>Task Details</th>
                  <th style={{ padding: '16px 20px', fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-secondary)', textTransform: 'uppercase' }}>Project</th>
                  <th style={{ padding: '16px 20px', fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-secondary)', textTransform: 'uppercase' }}>Assignee</th>
                  <th style={{ padding: '16px 20px', fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-secondary)', textTransform: 'uppercase' }}>Priority</th>
                  <th style={{ padding: '16px 20px', fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-secondary)', textTransform: 'uppercase' }}>Status</th>
                  <th style={{ padding: '16px 20px', fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-secondary)', textTransform: 'uppercase' }}>Due Date</th>
                  <th style={{ padding: '16px 20px' }}></th>
                </tr>
              </thead>
              <tbody>
                {tasks.map(task => {
                  const overdue = isOverdue(task.dueDate, task.status);
                  return (
                    <tr 
                      key={task.id} 
                      onClick={() => navigate(`/projects/${task.projectId}`)}
                      className="task-table-row"
                      style={{ 
                        borderBottom: '1px solid var(--border)',
                        cursor: 'pointer',
                        transition: 'var(--transition)'
                      }}
                    >
                      {/* Title & Desc */}
                      <td style={{ padding: '18px 20px', maxWidth: '300px' }}>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                          <span style={{ fontWeight: 600, color: 'var(--text-primary)', fontSize: '0.95rem' }} className="task-row-title">
                            {task.title}
                          </span>
                          <span style={{ 
                            fontSize: '0.8rem', 
                            color: 'var(--text-muted)',
                            whiteSpace: 'nowrap',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis'
                          }}>
                            {task.description || 'No description'}
                          </span>
                        </div>
                      </td>

                      {/* Project Name */}
                      <td style={{ padding: '18px 20px', fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <Folder size={14} style={{ color: 'var(--primary)', opacity: 0.7 }} />
                          <span>{task.project.name}</span>
                        </div>
                      </td>

                      {/* Assignee */}
                      <td style={{ padding: '18px 20px' }}>
                        {task.assignee ? (
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <img src={task.assignee.avatar} style={{ width: '22px', height: '22px', borderRadius: '50%' }} />
                            <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>{task.assignee.name}</span>
                          </div>
                        ) : (
                          <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)', fontStyle: 'italic' }}>Unassigned</span>
                        )}
                      </td>

                      {/* Priority */}
                      <td style={{ padding: '18px 20px' }}>
                        <span className={`badge badge-${task.priority.toLowerCase()}`} style={{ fontSize: '0.65rem' }}>
                          {task.priority}
                        </span>
                      </td>

                      {/* Status */}
                      <td style={{ padding: '18px 20px' }}>
                        <span className={`badge badge-${task.status.toLowerCase()}`} style={{ fontSize: '0.65rem' }}>
                          {task.status.replace('_', ' ')}
                        </span>
                      </td>

                      {/* Due Date */}
                      <td style={{ padding: '18px 20px', fontSize: '0.85rem' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: overdue ? 'var(--danger)' : 'var(--text-secondary)' }}>
                          <Calendar size={14} />
                          <span style={{ fontWeight: overdue ? 600 : 400 }}>{formatDate(task.dueDate)}</span>
                        </div>
                      </td>

                      {/* Link Indicator */}
                      <td style={{ padding: '18px 20px', textAlign: 'right' }}>
                        <ArrowUpRight size={16} className="task-row-chevron" style={{ color: 'var(--text-muted)', transition: 'var(--transition)' }} />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

    </div>
  );
};

export default Tasks;
