import React from 'react';
import { useAuth } from '../../../context/AuthContext';

export default function Overview() {
  const { currentUser, employees, attendanceLogs } = useAuth();
  
  const deptMembers = employees.filter(e => e.dept === currentUser?.dept);
  const deptLogs = attendanceLogs.filter(l => l.dept === currentUser?.dept);

  return (
    <div className="hr-stack">
      <div className="hr-card hr-panel manager-card">
        <div className="manager-card__header">
          <h3 className="manager-card__title">
            Dữ Liệu Nhân Sự & Chấm Công Thuộc: {currentUser?.dept}
          </h3>
          <p className="manager-card__desc">
            Người quản lý chỉ xem được nhân sự thuộc phòng ban mình phụ trách (Chế độ xem — việc thêm/xóa hồ sơ gốc thuộc về HR).
          </p>
        </div>

        <div className="manager-card__stat-grid">
          <div className="manager-card__stat-item manager-card__stat-item--blue">
            <span className="manager-card__stat-label manager-card__stat-label--blue">Tổng nhân sự phòng</span>
            <div className="manager-card__stat-value">{deptMembers.length} người</div>
          </div>
          <div className="manager-card__stat-item manager-card__stat-item--emerald">
            <span className="manager-card__stat-label manager-card__stat-label--emerald">Đã chấm công hôm nay</span>
            <div className="manager-card__stat-value">{deptLogs.length} lượt</div>
          </div>
          <div className="manager-card__stat-item manager-card__stat-item--amber">
            <span className="manager-card__stat-label manager-card__stat-label--amber">Đi muộn</span>
            <div className="manager-card__stat-value">
              {deptLogs.filter(l => l.status.includes('muộn')).length} người
            </div>
          </div>
          <div className="manager-card__stat-item manager-card__stat-item--purple">
            <span className="manager-card__stat-label manager-card__stat-label--purple">Nghỉ phép</span>
            <div className="manager-card__stat-value">0 người</div>
          </div>
        </div>

        <div className="hr-table-wrap">
          <table className="hr-table">
            <thead>
              <tr>
                <th>Mã NV</th>
                <th>Họ và tên</th>
                <th>Chức danh</th>
                <th>Ca làm việc</th>
                <th>FaceID</th>
                <th>Trạng thái tài khoản</th>
              </tr>
            </thead>
            <tbody>
              {deptMembers.map((e, idx) => (
                <tr key={idx}>
                  <td className="hr-table__code">{e.code}</td>
                  <td className="hr-table__name">{e.name}</td>
                  <td className="hr-table__text">{e.title}</td>
                  <td className="hr-table__text">{e.shift}</td>
                  <td>
                    <span className={`manager-card__face-status ${e.faceEnrolled ? 'manager-card__face-status--active' : 'manager-card__face-status--empty'}`}>
                      <i className={`fa-solid ${e.faceEnrolled ? 'fa-circle-check' : 'fa-circle-xmark'}`}></i>
                      <span>{e.faceEnrolled ? 'Đã kích hoạt' : 'Chưa có'}</span>
                    </span>
                  </td>
                  <td>
                    <span className="hr-badge hr-badge--emerald">
                      {e.accountStatus}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
