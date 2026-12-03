import React, { createContext, useContext, useState, useEffect } from 'react';
import { ROLES } from '../config/roles';
import { MODULES } from '../config/modules';
import { 
  DEFAULT_EMPLOYEES, 
  DEFAULT_USERS, 
  INITIAL_ATTENDANCE_LOGS, 
  INITIAL_LEAVE_REQUESTS, 
  INITIAL_ADJUST_REQUESTS, 
  INITIAL_SYSTEM_LOGS 
} from '../config/mockData';
import { fetchAttendanceLogs, fetchEmployees, fetchFaceProfiles, fetchRequests } from '../services/apiService';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {

  const [currentUser, setCurrentUser] = useState(() => {
    try {
      const saved = sessionStorage.getItem('lotushr_current_user');
      if (saved) return JSON.parse(saved);
    } catch {}

    return {
      role: 'employee',
      name: 'Nhân viên',
      userName: 'Nguyễn Văn An',
      empCode: 'NV001',
      dept: 'Phòng Kỹ thuật & Công nghệ',
      email: 'an.nguyen@lotushr.vn'
    };
  });

  const [isLoggedIn, setIsLoggedIn] = useState(true);
  const [activeModuleId, setActiveModuleId] = useState(() => {
    const role = currentUser?.role || 'employee';
    try {
      const savedMod = sessionStorage.getItem('lotushr_active_module');
      const found = MODULES.find(m => m.id === savedMod && m.roles.includes(role));
      if (found) return found.id;
    } catch {}
    const defaultMod = MODULES.find(m => m.roles.includes(role));
    return defaultMod ? defaultMod.id : 'emp-face-checkin';
  });

  const [employees, setEmployees] = useState(DEFAULT_EMPLOYEES);
  const [users, setUsers] = useState(DEFAULT_USERS);

  const [attendanceLogs, setAttendanceLogs] = useState(INITIAL_ATTENDANCE_LOGS);
  const [leaveRequests, setLeaveRequests] = useState(INITIAL_LEAVE_REQUESTS);
  const [adjustRequests, setAdjustRequests] = useState(INITIAL_ADJUST_REQUESTS);
  const [systemLogs, setSystemLogs] = useState(INITIAL_SYSTEM_LOGS);
  const [timesheetLocked, setTimesheetLocked] = useState(false);

  const [modals, setModals] = useState({
    profile: false,
    changePassword: false,
    logoutConfirm: false,
    guestGate: false
  });
  const [pendingGateModule, setPendingGateModule] = useState(null);

  const [toasts, setToasts] = useState([]);
  const addToast = (title, message, tone = 'blue') => {
    const id = Date.now() + Math.random();
    setToasts(prev => [...prev, { id, title, message, tone }]);
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id));
    }, 3800);
  };

  useEffect(() => {
    if (currentUser) {
      sessionStorage.setItem('lotushr_current_user', JSON.stringify(currentUser));
    } else {
      sessionStorage.removeItem('lotushr_current_user');
    }
  }, [currentUser]);

  useEffect(() => {
    if (activeModuleId) {
      sessionStorage.setItem('lotushr_active_module', activeModuleId);
    }
  }, [activeModuleId]);

  useEffect(() => {
    const companyCode = (currentUser && currentUser.companyCode) || 'CT1';
    let cancelled = false;

    Promise.allSettled([
      fetchEmployees(companyCode),
      fetchFaceProfiles(companyCode),
      fetchAttendanceLogs(companyCode),
      fetchRequests(companyCode)
    ]).then(([empRes, faceRes, logRes, reqRes]) => {
      if (cancelled) return;

      const faceMap = {};
      if (faceRes.status === 'fulfilled' && Array.isArray(faceRes.value)) {
        for (const item of faceRes.value) {
          faceMap[item.empCode] = item;
        }
      }

      if (empRes.status === 'fulfilled' && Array.isArray(empRes.value) && empRes.value.length > 0) {
        setEmployees(prev => {
          const prevMap = {};
          for (const p of prev || []) prevMap[p.code] = p;
          return empRes.value.map(e => {
            const face = faceMap[e.code];
            const old = prevMap[e.code];
            return {
              ...old,
              ...e,
              faceDescriptor: face ? face.descriptor : (faceRes.status === 'fulfilled' ? null : (old ? old.faceDescriptor : undefined)),
              faceSnapshot: face ? face.snapshotUrl : (faceRes.status === 'fulfilled' ? null : (old ? old.faceSnapshot : undefined)),
              faceEnrolled: faceRes.status === 'fulfilled' ? Boolean(face) : Boolean(face || e.faceEnrolled)
            };
          });
        });
      }

      if (logRes.status === 'fulfilled' && Array.isArray(logRes.value) && logRes.value.length > 0) {
        setAttendanceLogs(logRes.value.map(l => ({
          date: l.date,
          empCode: l.empCode,
          empName: l.empName,
          dept: l.dept,
          checkIn: l.checkIn,
          checkOut: l.checkOut,
          method: 'Khuôn mặt AI',
          liveness: l.similarity ? `Khớp ${l.similarity}% • Đạt` : 'Hợp lệ',
          status: l.status,
          snapshot: l.snapshotUrl
        })));
      }

      if (reqRes.status === 'fulfilled' && Array.isArray(reqRes.value)) {
        const mappedLeaves = reqRes.value
          .filter(r => r.requestType === 'NGHI_PHEP')
          .map(r => {
            const dt = new Date(r.startTime);
            const endDt = new Date(r.endTime);
            const dateStr = isNaN(dt.getTime()) ? '' : dt.toLocaleDateString('vi-VN');
            const days = (!isNaN(dt.getTime()) && !isNaN(endDt.getTime()))
              ? Math.max(1, Math.round((endDt - dt) / (1000 * 60 * 60 * 24)) || 1)
              : 1;
            return {
              id: r.id,
              empCode: r.empCode,
              empName: r.empName,
              dept: r.dept,
              date: dateStr,
              days,
              reason: r.reason,
              approverNote: r.approverNote || '',
              status: r.status
            };
          });
        if (mappedLeaves.length > 0) {
          setLeaveRequests(mappedLeaves);
        }

        const mappedAdjust = reqRes.value
          .filter(r => r.requestType === 'GIAI_TRINH')
          .map(r => {
            const dt = new Date(r.startTime);
            const dateStr = isNaN(dt.getTime()) ? '' : dt.toLocaleDateString('vi-VN');
            const timeStr = isNaN(dt.getTime()) ? '' : dt.toLocaleTimeString('vi-VN', { hour12: false });
            return {
              id: r.id,
              empCode: r.empCode,
              empName: r.empName,
              dept: r.dept,
              date: dateStr,
              requestedTime: timeStr,
              reason: r.reason,
              attachmentUrl: r.attachmentUrl || null,
              approverNote: r.approverNote || '',
              status: r.status
            };
          });
        if (mappedAdjust.length > 0) {
          setAdjustRequests(mappedAdjust);
        }
      }
    }).catch(() => {});

    return () => {
      cancelled = true;
    };
  }, [currentUser?.companyCode]);

  const syncRequestsFromDb = async (companyCode = (currentUser && currentUser.companyCode) || 'CT1') => {
    try {
      const list = await fetchRequests(companyCode);
      if (!Array.isArray(list)) return;

      const mappedLeaves = list
        .filter(r => r.requestType === 'NGHI_PHEP')
        .map(r => {
          const dt = new Date(r.startTime);
          const endDt = new Date(r.endTime);
          const dateStr = isNaN(dt.getTime()) ? '' : dt.toLocaleDateString('vi-VN');
          const days = (!isNaN(dt.getTime()) && !isNaN(endDt.getTime()))
            ? Math.max(1, Math.round((endDt - dt) / (1000 * 60 * 60 * 24)) || 1)
            : 1;
          return {
            id: r.id,
            empCode: r.empCode,
            empName: r.empName,
            dept: r.dept,
            date: dateStr,
            days,
            reason: r.reason,
            approverNote: r.approverNote || '',
            status: r.status
          };
        });
      setLeaveRequests(mappedLeaves);

      const mappedAdjust = list
        .filter(r => r.requestType === 'GIAI_TRINH')
        .map(r => {
          const dt = new Date(r.startTime);
          const dateStr = isNaN(dt.getTime()) ? '' : dt.toLocaleDateString('vi-VN');
          const timeStr = isNaN(dt.getTime()) ? '' : dt.toLocaleTimeString('vi-VN', { hour12: false });
          return {
            id: r.id,
            empCode: r.empCode,
            empName: r.empName,
            dept: r.dept,
            date: dateStr,
            requestedTime: timeStr,
            reason: r.reason,
            attachmentUrl: r.attachmentUrl || null,
            approverNote: r.approverNote || '',
            status: r.status
          };
        });
      setAdjustRequests(mappedAdjust);
    } catch {}
  };

  useEffect(() => {
    if (!currentUser || currentUser.role !== 'employee') return;
    let notified = {};
    try {
      notified = JSON.parse(sessionStorage.getItem('lotushr_notified_adjust') || '{}');
    } catch {}
    let changed = false;
    [...(adjustRequests || []), ...(leaveRequests || [])].forEach(req => {
      if (
        req.empCode === currentUser.empCode &&
        (req.status === 'Đã phê duyệt' || req.status === 'Từ chối') &&
        notified[req.id] !== req.status
      ) {
        notified[req.id] = req.status;
        changed = true;
        const isLeave = req.days !== undefined;
        const label = isLeave ? 'Đơn xin nghỉ phép' : 'Yêu cầu chấm công dự phòng';
        if (req.status === 'Đã phê duyệt') {
          addToast(
            isLeave ? 'Quản lý đã duyệt đơn nghỉ phép' : 'Quản lý đã duyệt chấm công',
            `${label} ngày ${req.date} đã được Quản lý duyệt.`,
            'emerald'
          );
        } else {
          addToast(
            isLeave ? 'Quản lý đã từ chối đơn nghỉ phép' : 'Quản lý đã từ chối chấm công',
            `${label} ngày ${req.date} đã bị từ chối.`,
            'rose'
          );
        }
      }
    });
    if (changed) {
      sessionStorage.setItem('lotushr_notified_adjust', JSON.stringify(notified));
    }
  }, [currentUser?.empCode, currentUser?.role, adjustRequests, leaveRequests]);

  const login = (roleKey, customName = null, customInfo = null) => {
    const profile = ROLES[roleKey] || ROLES.employee;
    const user = {
      role: profile.id,
      name: profile.name,
      userName: customName || (customInfo && customInfo.userName) || profile.userName,
      empCode: (customInfo && customInfo.empCode) || profile.empCode,
      dept: (customInfo && customInfo.dept) || profile.dept,
      email: (customInfo && customInfo.email) || profile.email || `${profile.empCode.toLowerCase()}@lotushr.vn`
    };
    setCurrentUser(user);
    setIsLoggedIn(true);

    const defaultMod = MODULES.find(m => m.roles.includes(roleKey));
    if (defaultMod) setActiveModuleId(defaultMod.id);

    addToast(`Đã chuyển vai trò: ${user.name}`, `Chào mừng ${user.userName}. Giao diện đã phân quyền tương ứng.`, 'emerald');
  };

  const logout = () => {
    setIsLoggedIn(false);
    setCurrentUser(null);
    setModals(prev => ({ ...prev, logoutConfirm: false }));
    addToast('Đã đăng xuất', 'Phiên làm việc đã kết thúc an toàn.', 'blue');
  };

  const openModal = (name) => setModals(prev => ({ ...prev, [name]: true }));
  const closeModal = (name) => setModals(prev => ({ ...prev, [name]: false }));

  const navigateModule = (modId) => {
    const mod = MODULES.find(m => m.id === modId);
    if (!mod) return;

    if (!isLoggedIn) {
      setPendingGateModule(mod);
      openModal('guestGate');
      return;
    }
    setActiveModuleId(mod.id);
  };

  return (
    <AuthContext.Provider value={{
      currentUser,
      isLoggedIn,
      activeModuleId,
      setActiveModuleId,
      navigateModule,
      login,
      logout,
      employees,
      setEmployees,
      users,
      setUsers,
      attendanceLogs,
      setAttendanceLogs,
      leaveRequests,
      setLeaveRequests,
      adjustRequests,
      setAdjustRequests,
      syncRequestsFromDb,
      systemLogs,
      setSystemLogs,
      timesheetLocked,
      setTimesheetLocked,
      modals,
      openModal,
      closeModal,
      pendingGateModule,
      toasts,
      addToast
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within an AuthProvider');
  return context;
}
