import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Users, Plus, Trash2, ArrowLeft, Settings, UserMinus, ShieldAlert } from 'lucide-react';
import KanbanBoard from '../components/KanbanBoard';
import TaskModal from '../components/TaskModal';
import InviteMemberModal from '../components/InviteMemberModal';

const ProjectDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { authenticatedFetch, user: currentUser } = useAuth();

  const [project, setProject] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Modals state
  const [selectedTask, setSelectedTask] = useState(null);
  const [isTaskModalOpen, setIsTaskModalOpen] = useState(false);
  const [isInviteModalOpen, setIsInviteModalOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);

  useEffect(() => {
    fetchProjectDetails();
  }, [id]);

  const fetchProjectDetails = async () => {
    setLoading(true);
    try {
      const res = await authenticatedFetch(`/api/projects/${id}`);
      if (res.ok) {
        const data = await res.json();
        setProject(data);
      } else {
        const data = await res.json();
        setError(data.error || 'Failed to load project details.');
      }
    } catch (err) {
      setError(err.message || 'An error occurred.');
    } finally {
      setLoading(false);
    }
  };

  const handleTaskStatusChange = async (taskId, newStatus) => {
    try {
      const res = await authenticatedFetch(`/api/tasks/${taskId}`, {
        method: 'PUT',
        body: JSON.stringify({ status: newStatus }),
      });
      if (res.ok) {
        // Refresh project details
        fetchProjectDetails();
      } else {
        const data = await res.json();
        alert(data.error || 'Could not update task status.');
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleTaskSaved = () => {
    fetchProjectDetails();
  };

  const handleTaskDeleted = () => {
    fetchProjectDetails();
  };

  const handleMemberAdded = () => {
    fetchProjectDetails();
  };

  const handleRemoveMember = async (userId) => {
    if (!window.confirm('Are you sure you want to remove this member from the project? This will also unassign their tasks.')) return;
    
    try {
      const res = await authenticatedFetch(`/api/projects/${id}/members/${userId}`, {
        method: 'DELETE',
      });
      if (res.ok) {
        fetchProjectDetails();
      } else {
        const data = await res.json();
        alert(data.error || 'Failed to remove member.');
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeleteProject = async () => {
    if (!window.confirm('WARNING: Deleting this project will permanently remove all tasks, comments, and project records. This action cannot be undone. Are you sure you want to proceed?')) return;

    try {
      const res = await authenticatedFetch(`/api/projects/${id}`, {
        method: 'DELETE',
      });
      if (res.ok) {
        navigate('/projects');
      } else {
        const data = await res.json();
        alert(data.error || 'Failed to delete project.');
      }
    } catch (err) {
      console.error(err);
    }
  };

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '60vh' }}>
        <p className="loading-text" style={{ fontSize: '1.1rem', color: 'var(--text-secondary)' }}>Loading workspace board...</p>
      </div>
    );
  }

  if (error || !project) {
    return (
      <div style={{ padding: '24px' }}>
        <button onClick={() => navigate('/projects')} className="btn btn-secondary btn-sm" style={{ marginBottom: '20px' }}>
          <ArrowLeft size={14} /> Back to projects
        </button>
        <div className="card glass" style={{ borderLeft: '4px solid var(--danger)', padding: '20px' }}>
          <h3 style={{ color: 'var(--danger)', marginBottom: '8px' }}>Workspace Error</h3>
          <p>{error || 'Project workspace not found.'}</p>
        </div>
      </div>
    );
  }

  const projectRole = project.userProjectRole; // 'ADMIN' or 'MEMBER'
  const isOwner = project.ownerId === currentUser.id || currentUser.systemRole === 'ADMIN';

  return (
    <div className="project-details-page animate-fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      
      {/* Workspace Header */}
      <section className="project-detail-header glass" style={{
        padding: '24px',
        borderRadius: 'var(--border-radius-lg)',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'start',
        flexWrap: 'wrap',
        gap: '20px'
      }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', flexGrow: 1, maxWidth: '700px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <button onClick={() => navigate('/projects')} className="btn-back-chevron" style={{ background: 'none', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer', display: 'flex' }}>
              <ArrowLeft size={20} />
            </button>
            <h2 style={{ fontSize: '1.6rem', fontWeight: 700 }}>{project.name}</h2>
            <span className={`badge ${projectRole === 'ADMIN' ? 'badge-urgent' : 'badge-todo'}`} style={{ fontSize: '0.65rem', verticalAlign: 'middle' }}>
              Project {projectRole}
            </span>
          </div>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', lineHeight: '1.4' }}>
            {project.description || <i>No description set for this project.</i>}
          </p>
        </div>

        {/* Action controls */}
        <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', alignSelf: 'center' }}>
          
          {/* Members button (toggles panel) */}
          <button className={`btn btn-secondary ${isSettingsOpen ? 'btn-active-purple' : ''}`} onClick={() => setIsSettingsOpen(!isSettingsOpen)}>
            <Users size={16} />
            <span>Collaborators ({project.members.length})</span>
          </button>

          {/* Add Task button (collaborative) */}
          {(projectRole === 'ADMIN' || projectRole === 'MEMBER') && (
            <button className="btn btn-primary" onClick={() => {
              setSelectedTask(null);
              setIsTaskModalOpen(true);
            }}>
              <Plus size={16} />
              <span>Create Task</span>
            </button>
          )}

          {/* Delete Project (Owner / System Admin only) */}
          {isOwner && (
            <button className="btn btn-danger" onClick={handleDeleteProject} title="Delete Project Workspace">
              <Trash2 size={16} />
            </button>
          )}
        </div>
      </section>

      {/* Slide-out settings panel for members */}
      {isSettingsOpen && (
        <section className="card glass project-members-panel animate-fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '20px', padding: '24px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h3 style={{ fontSize: '1.1rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Users size={18} style={{ color: 'var(--secondary)' }} /> Project Collaborators Settings
            </h3>
            {projectRole === 'ADMIN' && (
              <button className="btn btn-secondary btn-sm" onClick={() => setIsInviteModalOpen(true)}>
                <Plus size={14} /> Add Member
              </button>
            )}
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '16px' }}>
            {/* Owner view */}
            <div className="member-settings-row glass" style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '12px', borderRadius: 'var(--border-radius)', backgroundColor: 'rgba(255,255,255,0.01)' }}>
              <img src={project.owner.avatar} style={{ width: '32px', height: '32px', borderRadius: '50%' }} />
              <div style={{ display: 'flex', flexDirection: 'column', flexGrow: 1 }}>
                <span style={{ fontSize: '0.9rem', fontWeight: 600 }}>{project.owner.name}</span>
                <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Project Creator / Owner</span>
              </div>
              <span className="badge badge-urgent" style={{ fontSize: '0.65rem' }}>Owner</span>
            </div>

            {/* Invited Members view */}
            {project.members
              .filter(m => m.userId !== project.ownerId)
              .map(member => (
                <div key={member.id} className="member-settings-row glass" style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '12px', borderRadius: 'var(--border-radius)', backgroundColor: 'rgba(255,255,255,0.01)' }}>
                  <img src={member.user.avatar} style={{ width: '32px', height: '32px', borderRadius: '50%' }} />
                  <div style={{ display: 'flex', flexDirection: 'column', flexGrow: 1 }}>
                    <span style={{ fontSize: '0.9rem', fontWeight: 600 }}>{member.user.name}</span>
                    <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{member.user.email}</span>
                  </div>
                  
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span className={`badge ${member.role === 'ADMIN' ? 'badge-urgent' : 'badge-todo'}`} style={{ fontSize: '0.65rem' }}>
                      {member.role}
                    </span>

                    {/* Remove Member Control (Project Admin only, cannot remove owner) */}
                    {projectRole === 'ADMIN' && (
                      <button 
                        onClick={() => handleRemoveMember(member.userId)} 
                        className="btn-remove-member"
                        title="Remove member"
                        style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', display: 'flex' }}
                      >
                        <UserMinus size={14} className="hover-red" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
          </div>
        </section>
      )}

      {/* Kanban Board Container */}
      <section className="board-wrapper">
        <KanbanBoard 
          tasks={project.tasks}
          onTaskClick={(task) => {
            setSelectedTask(task);
            setIsTaskModalOpen(true);
          }}
          onTaskStatusChange={handleTaskStatusChange}
          onAddTaskClick={() => {
            setSelectedTask(null);
            setIsTaskModalOpen(true);
          }}
          projectRole={projectRole}
        />
      </section>

      {/* Modals integration */}
      <TaskModal 
        isOpen={isTaskModalOpen}
        onClose={() => setIsTaskModalOpen(false)}
        task={selectedTask}
        projectId={id}
        projectMembers={project.members}
        onSave={handleTaskSaved}
        onDelete={handleTaskDeleted}
        projectRole={projectRole}
      />

      <InviteMemberModal 
        isOpen={isInviteModalOpen}
        onClose={() => setIsInviteModalOpen(false)}
        projectId={id}
        onMemberAdded={handleMemberAdded}
      />

    </div>
  );
};

export default ProjectDetails;
