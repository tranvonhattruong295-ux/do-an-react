import React from 'react';
import { useAuth } from '../../../context/AuthContext';

export default function Schedule() {
  const { currentUser, attendanceLogs } = useAuth();
  const myLogs = attendanceLogs.filter(l => l.empCode === currentUser?.empCode);

  return (
    <div className="hr-card hr-panel employee-schedule">
      <div className="employee-schedule__header">
        <div>
          <h3 className="employee-schedule__title">
            Lịch Phân Ca & Bảng Công Cá Nhân — {currentUser?.userName} ({currentUser?.empCode})
          </h3>
          <p className="employee-schedule__desc">
            Ca làm việc được phân công bởi Bộ phận Nhân sự: <strong>Ca Hành chính (08:00 - 17:30, Thứ 2 - Thứ 6)</strong>. Nhân viên chỉ có quyền xem.
          </p>
        </div>
        <span className="employee-schedule__quota-tag">
          Quỹ phép năm còn lại: 10.5 ngày
        </span>
      </div>

      <div className="hr-table-wrap">
        <table className="hr-table">
          <thead>
            <tr>
              <th>Ngày làm việc</th>
              <th>Ca được phân</th>
              <th>Giờ Vào</th>
              <th>Giờ Ra</th>
              <th>Phương thức</th>
              <th>Trạng thái công</th>
            </tr>
          </thead>
          <tbody>
            {myLogs.map((l, idx) => (
              <tr key={idx}>
                <td className="hr-table__name">{l.date}</td>
                <td className="hr-table__text">Ca Hành chính (08:00 - 17:30)</td>
                <td className="hr-table__time">{l.checkIn}</td>
                <td className="hr-table__time hr-table__time--dark">{l.checkOut}</td>
                <td className="hr-table__text">
                  <span className="employee-schedule__method">
                    <i className={l.method.includes('Khuôn') ? 'fa-solid fa-camera employee-schedule__method-icon--face' : 'fa-solid fa-qrcode employee-schedule__method-icon--qr'}></i>
                    <span>{l.method}</span>
                  </span>
                </td>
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
