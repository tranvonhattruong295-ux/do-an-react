import React from 'react';
import { useAuth } from '../../../context/AuthContext';
import Camera from './Camera';
import History from './History';

export default function Checkin() {
  const { currentUser, attendanceLogs, setAttendanceLogs, adjustRequests } = useAuth();

  const empCode = currentUser?.empCode;
  const now = new Date();
  const todayStr = `${String(now.getDate()).padStart(2, '0')}/${String(now.getMonth() + 1).padStart(2, '0')}/${now.getFullYear()}`;

  const directLogs = attendanceLogs.filter(l => l.empCode === empCode);
  const todayLog = directLogs.find(l => l.date === todayStr) || null;

  const backupLogs = (adjustRequests || [])
    .filter(r => r.empCode === empCode && r.attachmentUrl)
    .map(r => {
      let displayStatus = 'Đang chờ Quản lý duyệt';
      if (r.status === 'Đã phê duyệt') displayStatus = 'Quản lý đã duyệt';
      if (r.status === 'Từ chối') displayStatus = 'Quản lý từ chối';
      return {
        empCode: r.empCode,
        empName: r.empName,
        dept: r.dept,
        date: r.date,
        checkIn: r.requestedTime,
        checkOut: '--:--',
        method: 'Chấm công dự phòng',
        liveness: r.reason,
        status: displayStatus,
        snapshot: r.attachmentUrl
      };
    });

  const myLogs = [...backupLogs, ...directLogs];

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

  return (
    <div className="checkin-layout">
      <Camera onCheckinSuccess={handleCheckinSuccess} todayLog={todayLog} />
      <History logs={myLogs} />
    </div>
  );
}
