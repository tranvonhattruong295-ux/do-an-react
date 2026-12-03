import React, { useState, useEffect } from 'react';
import { useAuth } from '../../../context/AuthContext';
import { createRequest } from '../../../services/apiService';

export default function Requests() {
  const { currentUser, leaveRequests, setLeaveRequests, adjustRequests, setAdjustRequests, syncRequestsFromDb, addToast } = useAuth();
  const [requestType, setRequestType] = useState('leave');
  const [date, setDate] = useState(() => new Date().toLocaleDateString('vi-VN'));
  const [reason, setReason] = useState('Xin nghỉ phép cá nhân 01 ngày');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    syncRequestsFromDb();
  }, []);

  const myLeaves = leaveRequests.filter(r => r.empCode === currentUser?.empCode);
  const myAdjusts = adjustRequests.filter(r => r.empCode === currentUser?.empCode);

  const toIsoDatePrefix = (inputDate) => {
    const clean = String(inputDate || '').trim();
    if (/^\d{4}-\d{2}-\d{2}$/.test(clean)) return clean;
    const parts = clean.split(/[/\-.]/);
    if (parts.length === 3) {
      const [d, m, y] = parts;
      if (y.length === 4) {
        return `${y}-${m.padStart(2, '0')}-${d.padStart(2, '0')}`;
      }
    }
    const now = new Date();
    const pad = (n) => String(n).padStart(2, '0');
    return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!currentUser?.empCode) return;
    setIsSubmitting(true);

    const isoDay = toIsoDatePrefix(date);
    const apiType = requestType === 'leave' ? 'NGHI_PHEP' : 'GIAI_TRINH';

    try {
      const created = await createRequest({
        empCode: currentUser.empCode,
        companyCode: currentUser.companyCode || 'CT1',
        requestType: apiType,
        startTime: `${isoDay}T08:00:00`,
        endTime: `${isoDay}T17:30:00`,
        reason: reason.trim()
      });

      if (requestType === 'leave') {
        setLeaveRequests(prev => [
          {
            id: created.id,
            empCode: created.empCode,
            empName: created.empName,
            dept: created.dept,
            date,
            days: 1,
            reason: created.reason,
            status: created.status || 'Chờ Quản lý duyệt',
            approverNote: ''
          },
          ...prev
        ]);
        addToast('Đã gửi đơn nghỉ phép', 'Đơn đã được lưu và chuyển đến Người quản lý phê duyệt.', 'emerald');
      } else {
        setAdjustRequests(prev => [
          {
            id: created.id,
            empCode: created.empCode,
            empName: created.empName,
            dept: created.dept,
            date,
            requestedTime: '08:00:00',
            reason: created.reason,
            attachmentUrl: null,
            status: created.status || 'Chờ Quản lý duyệt',
            approverNote: ''
          },
          ...prev
        ]);
        addToast('Đã gửi giải trình công', 'Đơn xin điều chỉnh giờ công đã được lưu và gửi tới Quản lý.', 'emerald');
      }
    } catch (err) {
      addToast('Gửi đơn thất bại', err?.message || 'Không thể lưu đơn lên máy chủ.', 'rose');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="requests-module">
      <div className="requests-module__form-col hr-card hr-panel">
        <h3 className="requests-module__title">Tạo Đơn Từ & Giải Trình Mới</h3>

        <form onSubmit={handleSubmit} className="requests-module__form">
          <div className="requests-module__group">
            <label className="requests-module__label">Loại đề xuất</label>
            <select 
              value={requestType} 
              onChange={(e) => {
                const nextType = e.target.value;
                setRequestType(nextType);
                if (nextType === 'leave' && reason === 'Quên chấm công khi vào ca') {
                  setReason('Xin nghỉ phép cá nhân 01 ngày');
                } else if (nextType === 'adjust' && reason === 'Xin nghỉ phép cá nhân 01 ngày') {
                  setReason('Quên chấm công khi vào ca');
                }
              }}
              className="requests-module__select"
            >
              <option value="leave">Đơn xin Nghỉ phép (Phép năm / Ốm)</option>
              <option value="adjust">Đơn giải trình Quên chấm công / Đi công tác</option>
            </select>
          </div>

          <div className="requests-module__group">
            <label className="requests-module__label">Ngày áp dụng</label>
            <input 
              type="text" 
              required
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="requests-module__input" 
            />
          </div>

          <div className="requests-module__group">
            <label className="requests-module__label">Lý do chi tiết</label>
            <textarea 
              rows={3} 
              required
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="requests-module__textarea" 
            />
          </div>

          <button 
            type="submit" 
            className="requests-module__btn-submit"
          >
            Gửi Đơn Lên Quản Lý Phê Duyệt
          </button>
        </form>
      </div>

      <div className="requests-module__list-col hr-card hr-panel">
        <h3 className="requests-module__title">Trạng Thái Đơn Từ Cá Nhân Đã Gửi</h3>

        <div className="requests-module__card-list">
          {myLeaves.map((r, idx) => (
            <div key={idx} className="requests-module__item-card">
              <div className="requests-module__item-info">
                <div className="requests-module__item-top">
                  <span className="requests-module__item-code">{r.id}</span>
                  <span className="requests-module__item-title">Nghỉ phép: {r.days} ngày</span>
                  <span className="requests-module__item-date">• Ngày {r.date}</span>
                </div>
                <div className="requests-module__item-reason">Lý do: "{r.reason}"</div>
                {r.approverNote && (
                  <div className="requests-module__item-note">
                    <i className="fa-solid fa-circle-check"></i> {r.approverNote}
                  </div>
                )}
              </div>
              <span className={`requests-module__status-pill ${
                r.status === 'Đã phê duyệt' 
                  ? 'requests-module__status-pill--approved' 
                  : r.status === 'Từ chối'
                  ? 'requests-module__status-pill--rejected'
                  : 'requests-module__status-pill--pending'
              }`}>
                {r.status}
              </span>
            </div>
          ))}

          {myAdjusts.map((r, idx) => (
            <div key={idx} className="requests-module__item-card">
              <div className="requests-module__item-info">
                <div className="requests-module__item-top">
                  <span className="requests-module__item-code">{r.id}</span>
                  <span className="requests-module__item-title">Điều chỉnh giờ vào: {r.requestedTime}</span>
                  <span className="requests-module__item-date">• Ngày {r.date}</span>
                </div>
                <div className="requests-module__item-reason">Giải trình: "{r.reason}"</div>
                {r.approverNote && (
                  <div className="requests-module__item-note">
                    <i className="fa-solid fa-circle-check"></i> {r.approverNote}
                  </div>
                )}
              </div>
              <span className={`requests-module__status-pill ${
                r.status === 'Đã phê duyệt' 
                  ? 'requests-module__status-pill--approved' 
                  : r.status === 'Từ chối'
                  ? 'requests-module__status-pill--rejected'
                  : 'requests-module__status-pill--pending'
              }`}>
                {r.status}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
