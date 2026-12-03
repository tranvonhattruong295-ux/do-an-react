import React, { useState, useEffect } from 'react';
import { useAuth } from '../../../context/AuthContext';
import { approveRequest } from '../../../services/apiService';

export default function Adjust() {
  const { currentUser, adjustRequests, setAdjustRequests, syncRequestsFromDb, addToast } = useAuth();
  const [previewPhoto, setPreviewPhoto] = useState(null);

  useEffect(() => {
    syncRequestsFromDb();
  }, []);

  const handleDecision = async (id, newStatus) => {
    const action = newStatus === 'Đã phê duyệt' ? 'CHAP_THUAN' : 'TU_CHOI';
    const noteText = `Xác nhận bởi Quản lý: ${currentUser?.userName}`;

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

    setAdjustRequests(prev => prev.map(req => {
      if (req.id === id) {
        return {
          ...req,
          status: newStatus,
          approverNote: noteText
        };
      }
      return req;
    }));

    addToast(
      'Xử lý chấm công dự phòng',
      `Đã cập nhật trạng thái đơn ${id} thành "${newStatus}".`,
      newStatus === 'Đã phê duyệt' ? 'emerald' : 'rose'
    );
  };

  return (
    <div className="hr-card hr-panel manager-card">
      <div className="manager-card__header">
        <h3 className="manager-card__title">
          Danh Sách Duyệt Chấm Công Dự Phòng &amp; Điều Chỉnh Giờ Công
        </h3>
        <p className="manager-card__desc">
          Quản lý kiểm tra giờ ghi nhận, lý do và ảnh chụp tại nơi làm việc để xác nhận công hợp lệ cho nhân viên.
        </p>
      </div>

      <div className="manager-card__requests-list">
        {adjustRequests.map((req, idx) => (
          <div key={req.id || idx} className="manager-card__request-item">
            <div className="manager-card__req-body">
              <div className="manager-card__req-head">
                <span className="manager-card__req-id manager-card__req-id--indigo">{req.id}</span>
                <span className="manager-card__req-name">{req.empName} ({req.empCode})</span>
                <span className="manager-card__req-dept">• {req.dept}</span>
              </div>
              <div className="manager-card__req-meta">
                Ngày: <strong>{req.date}</strong> • Giờ cụ thể: <strong className="manager-card__req-highlight">{req.requestedTime}</strong>
              </div>
              <div className="manager-card__req-reason">Lý do: &quot;{req.reason}&quot;</div>
              {req.attachmentUrl && (
                <div className="manager-card__attachment">
                  <img
                    src={req.attachmentUrl}
                    alt="Ảnh minh chứng nơi làm việc"
                    className="manager-card__attachment-img"
                    onClick={() => setPreviewPhoto(req.attachmentUrl)}
                  />
                  <span className="manager-card__attachment-hint">Bấm vào ảnh để phóng to</span>
                </div>
              )}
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
                    <span>Duyệt chấm công</span>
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

      {previewPhoto && (
        <div className="backup-modal__overlay" onClick={() => setPreviewPhoto(null)}>
          <div className="backup-modal__preview-box" onClick={(e) => e.stopPropagation()}>
            <img src={previewPhoto} alt="Ảnh minh chứng phóng to" className="backup-modal__preview-full" />
            <button
              type="button"
              onClick={() => setPreviewPhoto(null)}
              className="backup-modal__btn-cancel"
            >
              Đóng
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
