import React from 'react';
import { useLocation, Link } from 'react-router-dom';
import { Bell, Search, User } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const Navbar = () => {
  const { user } = useAuth();
  const location = useLocation();

  // Determine page title based on path
  const getPageTitle = () => {
    const path = location.pathname;
    if (path.startsWith('/dashboard')) return 'Analytics Dashboard';
    if (path.startsWith('/projects/')) return 'Project Workspace';
    if (path.startsWith('/projects')) return 'My Projects';
    if (path.startsWith('/tasks')) return 'Task Central';
    return 'Team Task Manager';
  };

  return (
    <header className="navbar glass">
      <div className="navbar-left">
        <h1 className="navbar-title">{getPageTitle()}</h1>
      </div>

      <div className="navbar-right">
        <div className="navbar-search-wrapper">
          <Search size={18} className="search-icon" />
          <input 
            type="text" 
            placeholder="Quick search..." 
            className="navbar-search-input" 
          />
        </div>

        <button className="navbar-action-btn" title="Notifications">
          <Bell size={20} />
          <span className="notification-badge"></span>
        </button>

        <div className="navbar-profile">
          <img src={user?.avatar} alt={user?.name} className="navbar-avatar" />
          <span className="navbar-username">{user?.name}</span>
        </div>
      </div>
    </header>
  );
};

export default Navbar;
