import React from 'react';
import { useAuth } from '../../../context/AuthContext';

export default function Reports() {
  const { attendanceLogs, leaveRequests, adjustRequests, timesheetLocked, setTimesheetLocked, addToast } = useAuth();

  const approvedLeaves = leaveRequests.filter(r => r.status === 'Đã phê duyệt').length;
  const approvedAdjusts = adjustRequests.filter(r => r.status === 'Đã phê duyệt').length;

  const handleToggleLock = () => {
    setTimesheetLocked(prev => !prev);
    if (!timesheetLocked) {
      addToast('Đã chốt công & xuất báo cáo', 'Bộ phận Nhân sự đã khóa bảng công tháng 11 và tạo file đối soát lương.', 'emerald');
    } else {
      addToast('Đã mở khóa bảng công', 'Đã mở khóa để tiếp tục kiểm tra điều chỉnh.', 'blue');
    }
  };

  return (
    <div className="hr-card hr-panel hr-reports">
      <div className="hr-reports__header">
        <div>
          <h3 className="hr-reports__title">
            Tổng Hợp Chấm Công Toàn Công Ty & Xuất Báo Cáo Tính Lương
          </h3>
          <p className="hr-reports__desc">
            Bộ phận Nhân sự tổng hợp dữ liệu FaceID, đối soát các đơn đã được Quản lý duyệt và tiến hành chốt bảng công chính thức.
          </p>
        </div>
        <button 
          type="button" 
          onClick={handleToggleLock}
          className={`hr-reports__btn-lock ${
            timesheetLocked ? 'hr-reports__btn-lock--locked' : 'hr-reports__btn-lock--open'
          }`}
        >
          <i className={`fa-solid ${timesheetLocked ? 'fa-lock' : 'fa-file-export'}`}></i>
          <span>{timesheetLocked ? 'Đã Chốt Công & Xuất File (Khóa)' : 'Chốt Bảng Công Tháng 11 & Xuất Báo Cáo'}</span>
        </button>
      </div>

      <div className="hr-reports__stat-grid">
        <div className="hr-reports__stat-card">
          <span className="hr-reports__stat-label">Tổng lượt chấm công ghi nhận</span>
          <div className="hr-reports__stat-value">{attendanceLogs.length} lượt</div>
        </div>
        <div className="hr-reports__stat-card">
          <span className="hr-reports__stat-label">Đơn từ hợp lệ đã duyệt</span>
          <div className="hr-reports__stat-value hr-reports__stat-value--emerald">{approvedLeaves + approvedAdjusts} đơn</div>
        </div>
        <div className="hr-reports__stat-card">
          <span className="hr-reports__stat-label">Trạng thái kỳ công tháng</span>
          <div className={`hr-reports__period-value ${timesheetLocked ? 'hr-reports__stat-value--emerald' : 'hr-reports__stat-value--amber'}`}>
            {timesheetLocked ? 'Đã khóa sổ & Xuất file' : 'Đang mở đối soát'}
          </div>
        </div>
      </div>

      <div className="hr-table-wrap">
        <table className="hr-table">
          <thead>
            <tr>
              <th>Nhân viên</th>
              <th>Phòng ban</th>
              <th>Ngày</th>
              <th>Giờ Vào</th>
              <th>Phương thức</th>
              <th>Kết quả FaceID</th>
              <th>Trạng thái</th>
            </tr>
          </thead>
          <tbody>
            {attendanceLogs.map((l, idx) => (
              <tr key={idx}>
                <td className="hr-table__name">{l.empName} ({l.empCode})</td>
                <td className="hr-table__text">{l.dept}</td>
                <td className="hr-table__text">{l.date}</td>
                <td className="hr-table__time">{l.checkIn}</td>
                <td className="hr-table__text">{l.method}</td>
                <td className="hr-table__liveness">{l.liveness}</td>
                <td>
                  <span className={`hr-badge ${
                    l.status.includes('Đúng') ? 'hr-badge--emerald' : 'hr-badge--amber'
                  }`}>
                    {l.status}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
