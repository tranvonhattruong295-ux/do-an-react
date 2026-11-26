import React from 'react';
import { useAuth } from '../../../context/AuthContext';

export default function Adjust() {
  const { currentUser, adjustRequests, setAdjustRequests, addToast } = useAuth();

  const handleDecision = (id, newStatus) => {
    setAdjustRequests(prev => prev.map(req => {
      if (req.id === id) {
        return {
          ...req,
          status: newStatus,
          approverNote: `Xác nhận bởi Quản lý: ${currentUser?.userName}`
        };
      }
      return req;
    }));
    addToast('Xử lý giải trình công', `Đã cập nhật trạng thái đơn ${id} thành "${newStatus}".`, newStatus === 'Đã phê duyệt' ? 'emerald' : 'rose');
  };

  return (
    <div className="hr-card hr-panel manager-card">
      <div className="manager-card__header">
        <h3 className="manager-card__title">
          Danh Sách Đơn Giải Trình & Điều Chỉnh Giờ Công ({currentUser?.dept})
        </h3>
        <p className="manager-card__desc">
          Quản lý kiểm tra tính xác thực (đi công tác, gặp khách hàng, quên bấm vân tay/FaceID) để xác nhận cập nhật giờ công hợp lệ.
        </p>
      </div>

      <div className="manager-card__requests-list">
        {adjustRequests.map((req, idx) => (
          <div key={idx} className="manager-card__request-item">
            <div className="manager-card__req-body">
              <div className="manager-card__req-head">
                <span className="manager-card__req-id manager-card__req-id--indigo">{req.id}</span>
                <span className="manager-card__req-name">{req.empName} ({req.empCode})</span>
                <span className="manager-card__req-dept">• {req.dept}</span>
              </div>
              <div className="manager-card__req-meta">
                Ngày phát sinh: <strong>{req.date}</strong> • Đề xuất điều chỉnh giờ vào: <strong className="manager-card__req-highlight">{req.requestedTime}</strong>
              </div>
              <div className="manager-card__req-reason">Lý do giải trình: "{req.reason}"</div>
              {req.approverNote && (
                <div className="manager-card__req-note">
                  <i className="fa-solid fa-circle-check"></i> {req.approverNote}
                </div>
              )}
            </div>

            <div className="manager-card__req-actions">
              {req.status === 'Chờ Quản lý duyệt' ? (
                <>
                  <button 
                    type="button" 
                    onClick={() => handleDecision(req.id, 'Đã phê duyệt')}
                    className="manager-card__btn-approve"
                  >
                    <i className="fa-solid fa-check"></i>
                    <span>Duyệt điều chỉnh</span>
                  </button>
                  <button 
                    type="button" 
                    onClick={() => handleDecision(req.id, 'Từ chối')}
                    className="manager-card__btn-reject"
                  >
                    <i className="fa-solid fa-xmark"></i>
                    <span>Từ chối</span>
                  </button>
                </>
              ) : (
                <span className={`manager-card__status-pill ${
                  req.status === 'Đã phê duyệt' 
                    ? 'manager-card__status-pill--approved' 
                    : 'manager-card__status-pill--rejected'
                }`}>
                  {req.status}
                </span>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
