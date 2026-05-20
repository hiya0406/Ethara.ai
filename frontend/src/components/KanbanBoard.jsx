import React from 'react';
import { 
  Plus, 
  ChevronLeft, 
  ChevronRight, 
  Calendar, 
  User, 
  MessageSquare,
  MoreVertical,
  Trash2
} from 'lucide-react';

const COLUMNS = [
  { id: 'TODO', title: 'To Do', class: 'badge-todo' },
  { id: 'IN_PROGRESS', title: 'In Progress', class: 'badge-in_progress' },
  { id: 'IN_REVIEW', title: 'In Review', class: 'badge-in_review' },
  { id: 'DONE', title: 'Completed', class: 'badge-done' }
];

const KanbanBoard = ({ tasks, onTaskClick, onTaskStatusChange, onAddTaskClick, projectRole }) => {
  const getTasksByStatus = (status) => {
    return tasks.filter(task => task.status === status);
  };

  const handleMove = (e, task, direction) => {
    e.stopPropagation();
    const statusOrder = ['TODO', 'IN_PROGRESS', 'IN_REVIEW', 'DONE'];
    const currentIndex = statusOrder.indexOf(task.status);
    let nextIndex = currentIndex + direction;
    
    if (nextIndex >= 0 && nextIndex < statusOrder.length) {
      onTaskStatusChange(task.id, statusOrder[nextIndex]);
    }
  };

  const isOverdue = (dueDate, status) => {
    if (!dueDate || status === 'DONE') return false;
    return new Date(dueDate) < new Date();
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return '';
    const date = new Date(dateStr);
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  };

  return (
    <div className="kanban-container">
      <div className="kanban-grid">
        {COLUMNS.map(col => {
          const colTasks = getTasksByStatus(col.id);
          return (
            <div key={col.id} className="kanban-column glass">
              <div className="kanban-column-header">
                <div className="column-title-wrapper">
                  <span className={`status-indicator ${col.class}`}></span>
                  <h3>{col.title}</h3>
                  <span className="task-count-badge">{colTasks.length}</span>
                </div>
                {col.id === 'TODO' && (projectRole === 'ADMIN' || projectRole === 'MEMBER') && (
                  <button 
                    onClick={onAddTaskClick} 
                    className="add-task-btn"
                    title="Add new task"
                  >
                    <Plus size={16} />
                  </button>
                )}
              </div>

              <div className="kanban-task-list">
                {colTasks.length === 0 ? (
                  <div className="empty-column-placeholder">
                    No tasks here
                  </div>
                ) : (
                  colTasks.map(task => {
                    const overdue = isOverdue(task.dueDate, task.status);
                    return (
                      <div 
                        key={task.id} 
                        className={`kanban-task-card card card-hover ${overdue ? 'task-overdue-border' : ''}`}
                        onClick={() => onTaskClick(task)}
                      >
                        <div className="task-card-header">
                          <span className={`badge badge-${task.priority.toLowerCase()}`}>
                            {task.priority}
                          </span>
                          
                          <div className="task-card-actions">
                            {task.status !== 'TODO' && (
                              <button 
                                onClick={(e) => handleMove(e, task, -1)} 
                                className="task-move-btn"
                                title="Move left"
                              >
                                <ChevronLeft size={14} />
                              </button>
                            )}
                            {task.status !== 'DONE' && (
                              <button 
                                onClick={(e) => handleMove(e, task, 1)} 
                                className="task-move-btn"
                                title="Move right"
                              >
                                <ChevronRight size={14} />
                              </button>
                            )}
                          </div>
                        </div>

                        <h4 className="task-title">{task.title}</h4>
                        <p className="task-desc">{task.description || 'No description provided.'}</p>

                        <div className="task-card-footer">
                          <div className="task-footer-left">
                            {task.dueDate && (
                              <div className={`task-date ${overdue ? 'text-danger' : ''}`}>
                                <Calendar size={12} />
                                <span>{formatDate(task.dueDate)}</span>
                              </div>
                            )}
                          </div>

                          <div className="task-footer-right">
                            {task.assignee ? (
                              <img 
                                src={task.assignee.avatar} 
                                alt={task.assignee.name} 
                                className="task-assignee-avatar" 
                                title={`Assigned to ${task.assignee.name}`}
                              />
                            ) : (
                              <div className="task-unassigned-avatar" title="Unassigned">
                                <User size={12} />
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default KanbanBoard;
