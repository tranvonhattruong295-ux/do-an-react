import React from 'react';

export default function ErrorPanel({ alerts, onClear }) {
  return (
    <div className="hr-card checkin-history error-panel">
      <div className="checkin-history__header">
        <h3 className="checkin-history__title">
          <i className="fa-solid fa-triangle-exclamation error-panel__title-icon"></i>
          <span>Bảng Thông Báo Lỗi Chấm Công</span>
        </h3>
        <div className="error-panel__header-actions">
          <span className="error-panel__counter">
            {alerts.length} lỗi
          </span>
          {alerts.length > 0 && (
            <button
              type="button"
              onClick={onClear}
              className="error-panel__clear-btn"
            >
              Xóa
            </button>
          )}
        </div>
      </div>

      <div className="checkin-history__list">
        {alerts.length > 0 ? (
          alerts.map((item, idx) => (
            <div key={item.id || idx} className="error-panel__item">
              <div className="error-panel__item-top">
                <span className="error-panel__item-title">
                  <i className="fa-solid fa-circle-exclamation"></i>
                  <span>{item.title}</span>
                </span>
                <span className="error-panel__item-time">{item.time}</span>
              </div>
              <div className="error-panel__item-msg">{item.message}</div>
            </div>
          ))
        ) : (
          <div className="error-panel__empty">
            <i className="fa-solid fa-shield-check error-panel__empty-icon"></i>
            <div>Chưa có thông báo lỗi nào trong phiên chấm công.</div>
          </div>
        )}
      </div>
    </div>
  );
}
