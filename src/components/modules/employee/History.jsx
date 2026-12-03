import React from 'react';
import { useAuth } from '../../../context/AuthContext';

export default function History({ logs: propLogs }) {
  const { currentUser, attendanceLogs, adjustRequests } = useAuth();

  const empCode = currentUser?.empCode;
  const directLogs = (attendanceLogs || []).filter(l => l.empCode === empCode);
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

  const logs = propLogs || [...backupLogs, ...directLogs];

  return (
    <div className="hr-card checkin-history checkin-history__panel">
      <div className="checkin-history__header">
        <h3 className="checkin-history__title">Lịch sử Chấm công Cá nhân Gần đây</h3>
        <span className="checkin-history__counter">
          {logs.length} lượt
        </span>
      </div>

      <div className="checkin-history__list">
        {logs.length > 0 ? (
          logs.map((log, idx) => (
            <div key={idx} className="checkin-history__item">
              <div className="checkin-history__item-left">
                {log.snapshot ? (
                  <img src={log.snapshot} alt="Face Scan" className="checkin-history__thumb-img" />
                ) : (
                  <div className="checkin-history__thumb-box">
                    <i className="fa-solid fa-camera"></i>
                  </div>
                )}
                <div className="checkin-history__meta">
                  <div className="checkin-history__main-line">
                    Ngày {log.date} • Vào: <span className="checkin-history__time">{log.checkIn}</span> • Ra: <span className="checkin-history__time">{log.checkOut || '--:--'}</span>
                  </div>
                  <div className="checkin-history__sub-line">{log.method} • {log.liveness}</div>
                </div>
              </div>
              <span className={`checkin-history__status-pill ${
                log.status.includes('chờ')
                  ? 'checkin-history__status-pill--pending'
                  : log.status.includes('Từ chối') || log.status.includes('từ chối')
                    ? 'checkin-history__status-pill--rejected'
                    : log.status.includes('Đúng') || log.status.includes('duyệt')
                      ? 'checkin-history__status-pill--ontime'
                      : 'checkin-history__status-pill--late'
              }`}>
                {log.status}
              </span>
            </div>
          ))
        ) : (
          <div className="checkin-history__empty">
            Chưa có lượt chấm công nào trong phiên làm việc.
          </div>
        )}
      </div>
    </div>
  );
}
