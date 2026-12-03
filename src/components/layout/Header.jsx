import React, { useState, useRef, useEffect } from 'react';
import Logo from '../common/Logo';
import Clock from '../common/Clock';
import UserMenu from './UserMenu';
import { useAuth } from '../../context/AuthContext';
import { MODULES } from '../../config/modules';

export default function Header() {
  const { currentUser, activeModuleId, navigateModule, employees, adjustRequests, leaveRequests } = useAuth();
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const containerRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener('click', handleClickOutside);
    return () => document.removeEventListener('click', handleClickOutside);
  }, []);

  const roleModules = currentUser
    ? MODULES.filter(m => m.roles.includes(currentUser.role))
    : [];

  const pendingHRCount = currentUser?.role === 'hr'
    ? (employees || []).filter(e => e.accountStatus === 'Chờ duyệt').length
    : 0;

  const pendingManagerAdjustCount = currentUser?.role === 'manager'
    ? (adjustRequests || []).filter(r => r.status === 'Chờ Quản lý duyệt').length
    : 0;

  const pendingManagerLeaveCount = currentUser?.role === 'manager'
    ? (leaveRequests || []).filter(r => r.status === 'Chờ Quản lý duyệt').length
    : 0;

  return (
    <header className="header">
      <div className="header__left">
        <Logo to="/" subtitle="Trang chủ" />
      </div>

      <nav className="header__nav">
        {roleModules.map(m => {
          const isActive = activeModuleId === m.id;
          const badgeCount = m.id === 'hr-profiles-depts'
            ? pendingHRCount
            : m.id === 'mgr-approve-adjust'
              ? pendingManagerAdjustCount
              : m.id === 'mgr-approve-leave'
                ? pendingManagerLeaveCount
                : 0;

          return (
            <button
              key={m.id}
              type="button"
              onClick={() => navigateModule(m.id)}
              className={`header__nav-btn ${isActive ? 'header__nav-btn--active' : ''}`}
            >
              <i className={`fa-solid ${m.icon} header__nav-icon`}></i>
              <span className="header__nav-label">{m.title}</span>
              {badgeCount > 0 && (
                <span className="header__nav-badge">{badgeCount} chờ</span>
              )}
            </button>
          );
        })}
      </nav>

      <div className="header__right">
        <div className="header__clock-wrapper">
          <Clock />
        </div>

        {currentUser && (
          <div className="header__user-dropdown" ref={containerRef}>
            <button
              type="button"
              onClick={() => setDropdownOpen(prev => !prev)}
              className="header__user-trigger"
            >
              <div className="header__avatar">
                {currentUser.empCode ? currentUser.empCode.slice(0, 2) : 'NV'}
              </div>
              <div className="header__user-meta">
                <div className="header__user-name">{currentUser.userName}</div>
                <div className="header__user-role">{currentUser.name}</div>
              </div>
              <i className={`fa-solid fa-chevron-down header__user-arrow ${dropdownOpen ? 'header__user-arrow--rotated' : ''}`}></i>
            </button>

            <UserMenu isOpen={dropdownOpen} onClose={() => setDropdownOpen(false)} />
          </div>
        )}
      </div>
    </header>
  );
}
