import React, { useState } from 'react';
import { useAuth } from '../../../context/AuthContext';
import { exportAttendanceExcel } from '../../../services/apiService';

export default function Reports() {
  const { currentUser, attendanceLogs, leaveRequests, adjustRequests, timesheetLocked, setTimesheetLocked, addToast } = useAuth();
  const [isExporting, setIsExporting] = useState(false);

  const approvedLeaves = leaveRequests.filter(r => r.status === 'Đã phê duyệt').length;
  const approvedAdjusts = adjustRequests.filter(r => r.status === 'Đã phê duyệt').length;

  const triggerDownload = (blob, filename) => {
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.URL.revokeObjectURL(url);
  };

  const handleExportExcel = async () => {
    setIsExporting(true);
    try {
      const blob = await exportAttendanceExcel(
        {
          logs: attendanceLogs,
          approvedCount: approvedLeaves + approvedAdjusts
        },
        currentUser?.companyCode || 'CT1'
      );
      triggerDownload(blob, 'Báo Cáo Bảng Công.xlsx');
      addToast('Xuất Excel thành công', 'Đã xuất bảng công ra file Báo Cáo Bảng Công.xlsx.', 'emerald');
    } catch {
      const csvRows = [
        ['STT', 'Mã NV', 'Họ và tên', 'Phòng ban', 'Ngày', 'Giờ Vào', 'Giờ Ra', 'Phương thức', 'Trạng thái'],
        ...attendanceLogs.map((l, idx) => [
          idx + 1,
          l.empCode,
          l.empName,
          l.dept,
          l.date,
          l.checkIn || '--:--',
          l.checkOut || '--:--',
          l.method,
          l.status
        ])
      ];
      const csvContent = '\uFEFF' + csvRows.map(r => r.map(v => `"${String(v ?? '').replace(/"/g, '""')}"`).join(',')).join('\n');
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      triggerDownload(blob, 'Bao_Cao_Bang_Cong.csv');
      addToast('Đã xuất file dự phòng CSV', 'Không kết nối được Backend nên đã tải về file CSV.', 'amber');
    } finally {
      setIsExporting(false);
    }
  };

  const handleToggleLock = async () => {
    const nextLocked = !timesheetLocked;
    setTimesheetLocked(nextLocked);
    if (nextLocked) {
      await handleExportExcel();
      addToast('Đã chốt công & khóa sổ', 'Bộ phận Nhân sự đã khóa bảng công tháng và xuất báo cáo Excel.', 'emerald');
    } else {
      addToast('Đã mở khóa bảng công', 'Đã mở khóa để tiếp tục kiểm tra điều chỉnh.', 'blue');
    }
  };

  return (
    <div className="hr-card hr-panel hr-reports">
      <div className="hr-reports__header">
        <div>
          <h3 className="hr-reports__title">
            Tổng Hợp Chấm Công Toàn Công Ty &amp; Xuất Báo Cáo Tính Lương
          </h3>
        </div>
        <div className="hr-reports__actions">
          <button
            type="button"
            disabled={isExporting}
            onClick={handleExportExcel}
            className="hr-reports__btn-export"
          >
            <i className="fa-solid fa-file-excel"></i>
            <span>{isExporting ? 'Đang xuất...' : 'Xuất File Excel'}</span>
          </button>
          <button
            type="button"
            onClick={handleToggleLock}
            className={`hr-reports__btn-lock ${
              timesheetLocked ? 'hr-reports__btn-lock--locked' : 'hr-reports__btn-lock--open'
            }`}
          >
            <i className={`fa-solid ${timesheetLocked ? 'fa-lock' : 'fa-file-export'}`}></i>
            <span>{timesheetLocked ? 'Đã Chốt Công & Khóa Sổ' : 'Chốt Bảng Công & Xuất Báo Cáo'}</span>
          </button>
        </div>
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
              <th>Giờ Ra</th>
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
                <td className="hr-table__time">{l.checkIn || '--:--'}</td>
                <td className="hr-table__time">{l.checkOut || '--:--'}</td>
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
