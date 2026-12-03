import React, { useState } from 'react';
import { useAuth } from '../../../context/AuthContext';
import Camera from './Camera';
import ErrorPanel from './ErrorPanel';

export default function Checkin() {
  const { currentUser, attendanceLogs, setAttendanceLogs } = useAuth();
  const [errorAlerts, setErrorAlerts] = useState([]);

  const empCode = currentUser?.empCode;
  const now = new Date();
  const todayStr = `${String(now.getDate()).padStart(2, '0')}/${String(now.getMonth() + 1).padStart(2, '0')}/${now.getFullYear()}`;

  const directLogs = attendanceLogs.filter(l => l.empCode === empCode);
  const todayLog = directLogs.find(l => l.date === todayStr) || null;

  const handleCheckinSuccess = (savedLog) => {
    setAttendanceLogs(prev => {
      const idx = prev.findIndex(item => item.empCode === savedLog.empCode && item.date === savedLog.date);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = { ...next[idx], ...savedLog };
        return next;
      }
      return [savedLog, ...prev];
    });
  };

  const handleErrorLog = (title, message) => {
    const time = new Date().toLocaleTimeString('vi-VN', { hour12: false });
    setErrorAlerts(prev => [
      { id: Date.now() + Math.random(), title, message, time },
      ...prev
    ]);
  };

  return (
    <div className="checkin-layout">
      <Camera
        onCheckinSuccess={handleCheckinSuccess}
        onErrorLog={handleErrorLog}
        todayLog={todayLog}
      />
      <ErrorPanel
        alerts={errorAlerts}
        onClear={() => setErrorAlerts([])}
      />
    </div>
  );
}
