import React, { useState, useEffect, useRef } from 'react';
import { X, Search, UserPlus } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const InviteMemberModal = ({ isOpen, onClose, projectId, onMemberAdded }) => {
  const { authenticatedFetch } = useAuth();
  const [email, setEmail] = useState('');
  const [role, setRole] = useState('MEMBER');
  
  // Search Autocomplete
  const [searchQuery, setSearchQuery] = useState('');
  const [suggestions, setSuggestions] = useState([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [searchLoading, setSearchLoading] = useState(false);
  
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  
  const suggestionRef = useRef(null);

  // Close suggestions dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (suggestionRef.current && !suggestionRef.current.contains(e.target)) {
        setShowSuggestions(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Handle autocomplete search
  useEffect(() => {
    const delayDebounce = setTimeout(async () => {
      if (searchQuery.trim().length >= 2) {
        setSearchLoading(true);
        try {
          const res = await authenticatedFetch(`/api/users/search?query=${encodeURIComponent(searchQuery)}`);
          if (res.ok) {
            const data = await res.json();
            setSuggestions(data);
            setShowSuggestions(true);
          }
        } catch (err) {
          console.error('Error fetching users:', err);
        } finally {
          setSearchLoading(false);
        }
      } else {
        setSuggestions([]);
        setShowSuggestions(false);
      }
    }, 300);

    return () => clearTimeout(delayDebounce);
  }, [searchQuery]);

  const handleSelectSuggestion = (user) => {
    setEmail(user.email);
    setSearchQuery(user.name);
    setShowSuggestions(false);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const targetEmail = email || searchQuery;
    if (!targetEmail.trim()) return setError('Please enter or select a valid email.');

    setLoading(true);
    setError('');
    setSuccess('');

    try {
      const res = await authenticatedFetch(`/api/projects/${projectId}/members`, {
        method: 'POST',
        body: JSON.stringify({ email: targetEmail, role }),
      });
      const data = await res.json();

      if (res.ok) {
        setSuccess('Member added successfully!');
        onMemberAdded(data);
        setEmail('');
        setSearchQuery('');
        setTimeout(() => {
          setSuccess('');
          onClose();
        }, 1500);
      } else {
        setError(data.error || 'Failed to add member.');
      }
    } catch (err) {
      setError(err.message || 'An error occurred.');
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content glass" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
          <h2>Invite Project Collaborator</h2>
          <button className="modal-close-btn" onClick={onClose} style={{ background: 'none', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer' }}>
            <X size={20} />
          </button>
        </div>

        {error && <div className="error-message" style={{ color: 'var(--danger)', fontSize: '0.9rem', marginBottom: '16px' }}>{error}</div>}
        {success && <div className="success-message" style={{ color: 'var(--success)', fontSize: '0.9rem', marginBottom: '16px' }}>{success}</div>}

        <form onSubmit={handleSubmit} style={{ position: 'relative' }}>
          <div className="form-group" ref={suggestionRef}>
            <label>Find User (Name or Email)</label>
            <div style={{ position: 'relative' }}>
              <input
                type="text"
                className="form-control"
                placeholder="Type member name or email..."
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setEmail(''); // clear concrete email on manual type
                }}
                required
              />
              {searchLoading && (
                <span style={{ position: 'absolute', right: '12px', top: '12px', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                  Searching...
                </span>
              )}
            </div>

            {/* Suggestions list */}
            {showSuggestions && suggestions.length > 0 && (
              <div className="suggestions-dropdown glass" style={{
                position: 'absolute',
                top: '74px',
                left: 0,
                right: 0,
                backgroundColor: 'var(--bg-sidebar)',
                border: '1px solid var(--border)',
                borderRadius: 'var(--border-radius)',
                zIndex: 10,
                maxHeight: '200px',
                overflowY: 'auto'
              }}>
                {suggestions.map(s => (
                  <div 
                    key={s.id} 
                    className="suggestion-item" 
                    onClick={() => handleSelectSuggestion(s)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '10px',
                      padding: '10px 14px',
                      cursor: 'pointer',
                      borderBottom: '1px solid rgba(255,255,255,0.03)'
                    }}
                  >
                    <img src={s.avatar} style={{ width: '24px', height: '24px', borderRadius: '50%' }} />
                    <div style={{ display: 'flex', flexDirection: 'column' }}>
                      <span style={{ fontSize: '0.9rem', fontWeight: 500 }}>{s.name}</span>
                      <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{s.email}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
            
            {showSuggestions && suggestions.length === 0 && searchQuery.length >= 2 && (
              <div style={{
                position: 'absolute',
                top: '74px',
                left: 0,
                right: 0,
                backgroundColor: 'var(--bg-sidebar)',
                border: '1px solid var(--border)',
                borderRadius: 'var(--border-radius)',
                padding: '14px',
                fontSize: '0.85rem',
                color: 'var(--text-muted)',
                zIndex: 10
              }}>
                No users found. They must sign up to the app first.
              </div>
            )}
          </div>

          <div className="form-group">
            <label>Project Role</label>
            <select
              className="form-control"
              value={role}
              onChange={(e) => setRole(e.target.value)}
            >
              <option value="MEMBER">Project Member (Can view & update tasks)</option>
              <option value="ADMIN">Project Admin (Can manage tasks & invite members)</option>
            </select>
          </div>

          <div className="form-actions" style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px', marginTop: '32px' }}>
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={loading}>
              <UserPlus size={16} />
              {loading ? 'Inviting...' : 'Add to Project'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default InviteMemberModal;
