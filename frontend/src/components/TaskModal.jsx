import React, { useState, useEffect } from 'react';
import { X, Calendar, User, MessageSquare, Send, Trash2, Edit } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const TaskModal = ({ 
  isOpen, 
  onClose, 
  task, 
  projectId, 
  projectMembers = [], 
  onSave, 
  onDelete, 
  projectRole 
}) => {
  const { authenticatedFetch, user: currentUser } = useAuth();
  
  // Mode: 'view' or 'edit' or 'create'
  const [mode, setMode] = useState(task ? 'view' : 'create');
  
  // Form fields
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [status, setStatus] = useState('TODO');
  const [priority, setPriority] = useState('MEDIUM');
  const [dueDate, setDueDate] = useState('');
  const [assigneeId, setAssigneeId] = useState('');

  // Comment state
  const [comments, setComments] = useState([]);
  const [newComment, setNewComment] = useState('');
  const [commentsLoading, setCommentsLoading] = useState(false);
  const [submitLoading, setSubmitLoading] = useState(false);
  const [error, setError] = useState('');

  // Synchronize fields when task changes
  useEffect(() => {
    if (task) {
      setTitle(task.title || '');
      setDescription(task.description || '');
      setStatus(task.status || 'TODO');
      setPriority(task.priority || 'MEDIUM');
      setDueDate(task.dueDate ? task.dueDate.split('T')[0] : '');
      setAssigneeId(task.assigneeId || '');
      setMode('view');
      fetchComments();
    } else {
      setTitle('');
      setDescription('');
      setStatus('TODO');
      setPriority('MEDIUM');
      setDueDate('');
      setAssigneeId('');
      setMode('create');
      setComments([]);
    }
    setError('');
  }, [task, isOpen]);

  const fetchComments = async () => {
    if (!task) return;
    setCommentsLoading(true);
    try {
      const res = await authenticatedFetch(`/api/tasks/${task.id}`);
      if (res.ok) {
        const fullTask = await res.json();
        setComments(fullTask.comments || []);
      }
    } catch (err) {
      console.error('Error fetching comments:', err);
    } finally {
      setCommentsLoading(false);
    }
  };

  const handleCreateOrUpdate = async (e) => {
    e.preventDefault();
    if (!title.trim()) return setError('Title is required.');

    setSubmitLoading(true);
    setError('');
    
    const payload = {
      title,
      description,
      status,
      priority,
      dueDate: dueDate || null,
      assigneeId: assigneeId ? parseInt(assigneeId) : null,
      projectId: parseInt(projectId),
    };

    try {
      let res;
      if (mode === 'create') {
        res = await authenticatedFetch('/api/tasks', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
      } else {
        res = await authenticatedFetch(`/api/tasks/${task.id}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
      }

      if (res.ok) {
        const savedTask = await res.json();
        onSave(savedTask);
        onClose();
      } else {
        const data = await res.json();
        setError(data.error || 'Failed to save task.');
      }
    } catch (err) {
      setError(err.message || 'An error occurred.');
    } finally {
      setSubmitLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!window.confirm('Are you sure you want to delete this task?')) return;
    
    setSubmitLoading(true);
    try {
      const res = await authenticatedFetch(`/api/tasks/${task.id}`, {
        method: 'DELETE',
      });
      if (res.ok) {
        onDelete(task.id);
        onClose();
      } else {
        const data = await res.json();
        setError(data.error || 'Failed to delete task.');
      }
    } catch (err) {
      setError(err.message || 'An error occurred.');
    } finally {
      setSubmitLoading(false);
    }
  };

  const handlePostComment = async (e) => {
    e.preventDefault();
    if (!newComment.trim()) return;

    try {
      const res = await authenticatedFetch(`/api/tasks/${task.id}/comments`, {
        method: 'POST',
        body: JSON.stringify({ content: newComment }),
      });
      if (res.ok) {
        const createdComment = await res.json();
        setComments([...comments, createdComment]);
        setNewComment('');
        // Trigger save callback to refresh logs on parent
        if (onSave) onSave();
      }
    } catch (err) {
      console.error('Error posting comment:', err);
    }
  };

  if (!isOpen) return null;

  const canModify = projectRole === 'ADMIN' || projectRole === 'MEMBER';
  const canDelete = projectRole === 'ADMIN';

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content glass" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>{mode === 'create' ? 'Create New Task' : mode === 'edit' ? 'Edit Task Settings' : 'Task Workspace'}</h2>
          <button className="modal-close-btn" onClick={onClose}>
            <X size={20} />
          </button>
        </div>

        {error && <div className="error-message" style={{ margin: '12px 0', color: 'var(--danger)', fontSize: '0.9rem' }}>{error}</div>}

        {mode === 'view' ? (
          <div className="task-detail-view">
            <div className="task-detail-header-panel">
              <h3 className="task-view-title">{task.title}</h3>
              <div className="task-meta-pills">
                <span className={`badge badge-${task.status.toLowerCase()}`}>{task.status.replace('_', ' ')}</span>
                <span className={`badge badge-${task.priority.toLowerCase()}`}>{task.priority} Priority</span>
              </div>
            </div>

            <p className="task-view-description">
              {task.description || <i>No description provided.</i>}
            </p>

            <div className="task-view-properties">
              <div className="prop-item">
                <Calendar size={16} />
                <div>
                  <span className="prop-label">Due Date</span>
                  <span className="prop-value">
                    {task.dueDate ? new Date(task.dueDate).toLocaleDateString('en-US', { dateStyle: 'medium' }) : 'No due date'}
                  </span>
                </div>
              </div>

              <div className="prop-item">
                <User size={16} />
                <div>
                  <span className="prop-label">Assignee</span>
                  <span className="prop-value">
                    {task.assignee ? (
                      <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <img src={task.assignee.avatar} className="task-assignee-avatar" style={{ width: '18px', height: '18px' }} />
                        {task.assignee.name}
                      </span>
                    ) : 'Unassigned'}
                  </span>
                </div>
              </div>
            </div>

            <div className="task-actions-row">
              {canModify && (
                <button className="btn btn-secondary btn-sm" onClick={() => setMode('edit')}>
                  <Edit size={14} /> Edit Task
                </button>
              )}
              {canDelete && (
                <button className="btn btn-danger btn-sm" onClick={handleDelete} disabled={submitLoading}>
                  <Trash2 size={14} /> Delete Task
                </button>
              )}
            </div>

            <hr className="divider" style={{ margin: '24px 0', border: 'none', borderTop: '1px solid var(--border)' }} />

            {/* Comments Section */}
            <div className="comments-section">
              <h4>Discussion & Comments</h4>
              
              <div className="comments-list">
                {commentsLoading ? (
                  <p className="loading-text">Loading discussion...</p>
                ) : comments.length === 0 ? (
                  <p className="empty-discussion">No messages yet. Start the conversation!</p>
                ) : (
                  comments.map(c => (
                    <div key={c.id} className="comment-bubble">
                      <img src={c.user.avatar} className="comment-avatar" />
                      <div className="comment-content-wrapper">
                        <div className="comment-user-meta">
                          <span className="comment-user">{c.user.name}</span>
                          <span className="comment-time">
                            {new Date(c.createdAt).toLocaleDateString()} at {new Date(c.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </span>
                        </div>
                        <p className="comment-text">{c.content}</p>
                      </div>
                    </div>
                  ))
                )}
              </div>

              {canModify && (
                <form onSubmit={handlePostComment} className="comment-form">
                  <input 
                    type="text" 
                    placeholder="Write a comment..." 
                    className="form-control"
                    value={newComment}
                    onChange={(e) => setNewComment(e.target.value)}
                  />
                  <button type="submit" className="btn btn-primary" style={{ padding: '10px' }}>
                    <Send size={16} />
                  </button>
                </form>
              )}
            </div>
          </div>
        ) : (
          /* Edit or Create Mode */
          <form onSubmit={handleCreateOrUpdate} className="task-form">
            <div className="form-group">
              <label>Task Title</label>
              <input 
                type="text" 
                className="form-control" 
                placeholder="Name your task..."
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label>Description</label>
              <textarea 
                className="form-control" 
                placeholder="What details should the assignee know?"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={3}
              />
            </div>

            <div className="grid-2">
              <div className="form-group">
                <label>Status</label>
                <select 
                  className="form-control"
                  value={status}
                  onChange={(e) => setStatus(e.target.value)}
                >
                  <option value="TODO">To Do</option>
                  <option value="IN_PROGRESS">In Progress</option>
                  <option value="IN_REVIEW">In Review</option>
                  <option value="DONE">Completed</option>
                </select>
              </div>

              <div className="form-group">
                <label>Priority</label>
                <select 
                  className="form-control"
                  value={priority}
                  onChange={(e) => setPriority(e.target.value)}
                >
                  <option value="LOW">Low</option>
                  <option value="MEDIUM">Medium</option>
                  <option value="HIGH">High</option>
                  <option value="URGENT">Urgent</option>
                </select>
              </div>
            </div>

            <div className="grid-2">
              <div className="form-group">
                <label>Due Date</label>
                <input 
                  type="date" 
                  className="form-control"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                />
              </div>

              <div className="form-group">
                <label>Assignee</label>
                <select 
                  className="form-control"
                  value={assigneeId}
                  onChange={(e) => setAssigneeId(e.target.value)}
                >
                  <option value="">Unassigned</option>
                  {projectMembers.map(m => (
                    <option key={m.user.id} value={m.user.id}>
                      {m.user.name} ({m.role})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="form-actions" style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px', marginTop: '24px' }}>
              {mode === 'edit' && (
                <button type="button" className="btn btn-secondary" onClick={() => setMode('view')}>
                  Cancel
                </button>
              )}
              <button type="submit" className="btn btn-primary" disabled={submitLoading}>
                {submitLoading ? 'Saving...' : mode === 'create' ? 'Create Task' : 'Save Changes'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};

export default TaskModal;
