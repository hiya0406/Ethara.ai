import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Plus, Users, FolderKanban, BookOpen, ArrowRight, User } from 'lucide-react';
import ProjectModal from '../components/ProjectModal';

const Projects = () => {
  const { authenticatedFetch, user } = useAuth();
  const navigate = useNavigate();
  
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);

  useEffect(() => {
    fetchProjects();
  }, []);

  const fetchProjects = async () => {
    setLoading(true);
    try {
      const res = await authenticatedFetch('/api/projects');
      if (res.ok) {
        const data = await res.json();
        setProjects(data);
      } else {
        setError('Failed to fetch projects list.');
      }
    } catch (err) {
      setError(err.message || 'An error occurred.');
    } finally {
      setLoading(false);
    }
  };

  const handleProjectCreated = (newProj) => {
    // Refresh project list, or append (but refresh gets populated relations like owner and member count)
    fetchProjects();
  };

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '60vh' }}>
        <p className="loading-text" style={{ fontSize: '1.1rem', color: 'var(--text-secondary)' }}>Loading workspaces...</p>
      </div>
    );
  }

  return (
    <div className="projects-page animate-fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '28px' }}>
      
      {/* Page Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px' }}>
        <div>
          <h2 style={{ fontSize: '1.6rem', fontWeight: 700, marginBottom: '4px' }}>Project Workspaces</h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>Select a workspace to manage tasks, invite team members, and view status</p>
        </div>
        
        <button className="btn btn-primary" onClick={() => setIsModalOpen(true)}>
          <Plus size={18} />
          <span>New Project</span>
        </button>
      </div>

      {error && <div style={{ color: 'var(--danger)', padding: '12px 0' }}>{error}</div>}

      {/* Projects Grid */}
      {projects.length === 0 ? (
        <div className="card glass empty-projects-panel" style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          textAlign: 'center',
          padding: '60px 40px',
          marginTop: '20px'
        }}>
          <div style={{
            width: '64px',
            height: '64px',
            borderRadius: '50%',
            backgroundColor: 'rgba(139, 92, 246, 0.1)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            marginBottom: '20px',
            color: 'var(--primary)'
          }}>
            <FolderKanban size={32} />
          </div>
          <h3 style={{ fontSize: '1.25rem', marginBottom: '8px' }}>No projects found</h3>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', maxWidth: '400px', marginBottom: '24px' }}>
            It looks like you don't belong to any project workspace yet. Create a new project to get started!
          </p>
          <button className="btn btn-primary" onClick={() => setIsModalOpen(true)}>
            <Plus size={18} />
            <span>Create Your First Project</span>
          </button>
        </div>
      ) : (
        <div className="grid-3">
          {projects.map(project => (
            <div 
              key={project.id} 
              className="card glass card-hover project-card"
              onClick={() => navigate(`/projects/${project.id}`)}
              style={{
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                minHeight: '220px',
                cursor: 'pointer',
                position: 'relative',
                overflow: 'hidden'
              }}
            >
              <div className="project-card-header" style={{ marginBottom: '16px' }}>
                <h3 style={{ fontSize: '1.2rem', fontWeight: 600, marginBottom: '8px' }} className="project-title-link">
                  {project.name}
                </h3>
                <p style={{ 
                  color: 'var(--text-secondary)', 
                  fontSize: '0.875rem',
                  lineHeight: '1.4',
                  display: '-webkit-box',
                  WebkitLineClamp: 3,
                  WebkitBoxOrient: 'vertical',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  minHeight: '58px'
                }}>
                  {project.description || <i>No description provided.</i>}
                </p>
              </div>

              <div className="project-card-footer" style={{ 
                display: 'flex', 
                justifyContent: 'space-between', 
                alignItems: 'center', 
                borderTop: '1px solid var(--border)',
                paddingTop: '16px',
                marginTop: '16px'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  {/* Owner avatar */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }} title={`Owner: ${project.owner.name}`}>
                    <img 
                      src={project.owner.avatar} 
                      alt={project.owner.name} 
                      style={{ width: '22px', height: '22px', borderRadius: '50%' }}
                    />
                    <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 500 }}>
                      {project.owner.id === user.id ? 'You' : project.owner.name.split(' ')[0]}
                    </span>
                  </div>

                  {/* Members count */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: '4px', color: 'var(--text-muted)' }} title={`${project.members?.length || 0} Members`}>
                    <Users size={14} />
                    <span style={{ fontSize: '0.75rem', fontWeight: 500 }}>{project.members?.length || 0}</span>
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '4px', color: 'var(--primary)', fontSize: '0.8rem', fontWeight: 600 }}>
                  <span>Open</span>
                  <ArrowRight size={14} className="arrow-hover" />
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Project Creation Modal */}
      <ProjectModal 
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onProjectCreated={handleProjectCreated}
      />

    </div>
  );
};

export default Projects;
