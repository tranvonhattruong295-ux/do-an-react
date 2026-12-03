import React, { useEffect } from 'react';
import { useAuth } from '../../../context/AuthContext';
import { approveRequest } from '../../../services/apiService';

export default function Leave() {
  const { currentUser, leaveRequests, setLeaveRequests, syncRequestsFromDb, addToast } = useAuth();

  useEffect(() => {
    syncRequestsFromDb();
  }, []);

  const handleDecision = async (id, newStatus) => {
    const action = newStatus === 'Đã phê duyệt' ? 'CHAP_THUAN' : 'TU_CHOI';
    const noteText = `Duyệt bởi Trưởng phòng: ${currentUser?.userName}`;

    try {
      await approveRequest(
        id,
        {
          approverEmpCode: currentUser?.empCode || 'QL003',
          action,
          note: noteText
        },
        currentUser?.companyCode || 'CT1'
      );
    } catch {}

    setLeaveRequests(prev => prev.map(req => {
      if (req.id === id) {
        return {
          ...req,
          status: newStatus,
          approverNote: noteText
        };
      }
      return req;
    }));
    addToast('Xử lý đơn nghỉ phép', `Đã chuyển trạng thái đơn ${id} thành "${newStatus}".`, newStatus === 'Đã phê duyệt' ? 'emerald' : 'rose');
  };

  return (
    <div className="hr-card hr-panel manager-card">
      <div className="manager-card__header">
        <h3 className="manager-card__title">
          Danh Sách Đơn Xin Nghỉ Phép Cần Phê Duyệt ({currentUser?.dept})
        </h3>
        <p className="manager-card__desc">
          Thẩm quyền dành riêng cho <strong>Người Quản lý</strong> ({currentUser?.userName}). Kết quả phê duyệt sẽ trả về ngay cho Nhân viên và HR.
        </p>
      </div>

      <div className="manager-card__requests-list">
        {leaveRequests.map((req, idx) => (
          <div key={idx} className="manager-card__request-item">
            <div className="manager-card__req-body">
              <div className="manager-card__req-head">
                <span className="manager-card__req-id manager-card__req-id--blue">{req.id}</span>
                <span className="manager-card__req-name">{req.empName} ({req.empCode})</span>
                <span className="manager-card__req-dept">• {req.dept}</span>
              </div>
              <div className="manager-card__req-meta">
                Xin nghỉ: <strong className="manager-card__req-highlight">{req.days} ngày</strong> vào ngày <strong>{req.date}</strong>
              </div>
              <div className="manager-card__req-reason">Lý do: "{req.reason}"</div>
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
                    <span>Phê duyệt</span>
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
