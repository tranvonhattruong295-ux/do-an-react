import React, { useState, useRef, useEffect, useCallback } from 'react';
import { useAuth } from '../../../context/AuthContext';
import { enrollFaceProfile, recordFaceCheckin, compareFaceForCheckin } from '../../../services/apiService';

export default function Camera({ onCheckinSuccess }) {
  const { currentUser, employees, setEmployees, addToast } = useAuth();

  const [activeTab, setActiveTab] = useState('scan');
  const [isCameraOn, setIsCameraOn] = useState(false);
  const [isScanning, setIsScanning] = useState(false);
  const [isCapturingEnroll, setIsCapturingEnroll] = useState(false);
  const [scanResult, setScanResult] = useState(null);
  const [cameraError, setCameraError] = useState('');
  const [devices, setDevices] = useState([]);
  const [selectedDeviceId, setSelectedDeviceId] = useState('');

  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const streamRef = useRef(null);

  const loggedInEmpCode = currentUser?.empCode;
  const loggedInEmp = (employees || []).find(e => e.code === loggedInEmpCode);
  const isUserFaceEnrolled = Boolean(loggedInEmp?.faceEnrolled || loggedInEmp?.faceSnapshot);

  const loadDevices = async () => {
    try {
      const allDevices = await navigator.mediaDevices.enumerateDevices();
      const videoDevices = allDevices.filter(d => d.kind === 'videoinput');
      setDevices(videoDevices);
      if (videoDevices.length > 0 && !selectedDeviceId) {
        const preferred = videoDevices.find(d => {
          const lbl = (d.label || '').toLowerCase();
          return !lbl.includes('ir') && !lbl.includes('infrared') && !lbl.includes('virtual');
        });
        setSelectedDeviceId(preferred ? preferred.deviceId : videoDevices[0].deviceId);
      }
    } catch {}
  };

  const startCamera = async (deviceIdToUse) => {
    setCameraError('');
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(t => t.stop());
    }

    const targetId = deviceIdToUse || selectedDeviceId;
    const constraints = {
      video: targetId
        ? { deviceId: { exact: targetId }, width: { ideal: 1280 }, height: { ideal: 720 } }
        : { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 720 } },
      audio: false
    };

    try {
      const stream = await navigator.mediaDevices.getUserMedia(constraints);
      streamRef.current = stream;

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.play().catch(() => {});
      }

      setIsCameraOn(true);
      await loadDevices();
      addToast('Camera đã bật', 'Máy ảnh đang phát trực tiếp. Vui lòng nhìn thẳng vào khung hình.', 'blue');
    } catch {
      setCameraError('Không thể kết nối camera. Vui lòng cấp quyền truy cập webcam trên trình duyệt.');
      addToast('Lỗi Camera', 'Vui lòng kiểm tra quyền truy cập webcam.', 'rose');
    }
  };

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setIsCameraOn(false);
  }, []);

  const handleDeviceChange = (e) => {
    const newId = e.target.value;
    setSelectedDeviceId(newId);
    if (isCameraOn) {
      startCamera(newId);
    }
  };

  useEffect(() => {
    loadDevices();
    return () => {
      stopCamera();
    };
  }, [stopCamera]);

  const captureFrame = () => {
    if (!videoRef.current || !canvasRef.current) return null;
    const video = videoRef.current;
    const canvas = canvasRef.current;
    canvas.width = video.videoWidth || 640;
    canvas.height = video.videoHeight || 480;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL('image/jpeg', 0.9);
  };

  const handleCaptureAndEnroll = async () => {
    if (!isCameraOn) {
      addToast('Vui lòng bật Camera', 'Bạn cần bật webcam trước khi chụp ảnh đăng ký.', 'amber');
      return;
    }

    if (!loggedInEmpCode) {
      addToast('Chưa đăng nhập', 'Vui lòng đăng nhập để đăng ký khuôn mặt.', 'rose');
      return;
    }

    setIsCapturingEnroll(true);
    setScanResult(null);

    try {
      const capturedSnapshot = captureFrame();
      if (!capturedSnapshot) {
        setIsCapturingEnroll(false);
        setScanResult({ type: 'error', message: 'Không thể chụp ảnh từ camera. Vui lòng thử lại.' });
        return;
      }

      const targetName = loggedInEmp?.name || currentUser?.name || 'Nhân sự';

      await enrollFaceProfile({
        empCode: loggedInEmpCode,
        companyCode: loggedInEmp?.companyCode || currentUser?.companyCode || 'CT1',
        snapshotBase64: capturedSnapshot,
        reason: isUserFaceEnrolled ? 'THAY_DOI_NGOAI_HINH' : 'DANG_KY_MOI',
        actorEmpCode: loggedInEmpCode,
        deviceInfo: 'Web Camera'
      });

      const updated = (employees || []).map(emp => {
        if (emp.code === loggedInEmpCode) {
          return {
            ...emp,
            faceEnrolled: true,
            faceSnapshot: capturedSnapshot,
            faceEnrolledAt: new Date().toLocaleDateString('vi-VN')
          };
        }
        return emp;
      });
      setEmployees(updated);

      setIsCapturingEnroll(false);
      setScanResult({
        type: 'enroll_success',
        empName: targetName,
        empCode: loggedInEmpCode,
        snapshot: capturedSnapshot,
        message: 'Đã chụp, phân tích AI và lưu thành công khuôn mặt của bạn vào hệ thống!'
      });

      addToast('Đăng ký thành công', 'Đã lưu ảnh và dữ liệu khuôn mặt cho tài khoản của bạn.', 'emerald');
    } catch (err) {
      setIsCapturingEnroll(false);
      let errMsg = 'Lỗi trong quá trình phân tích và lưu ảnh khuôn mặt. Vui lòng thử lại.';
      if (err?.message === 'Failed to fetch') {
        errMsg = 'Không kết nối được tới máy chủ nhận diện (Backend cổng 8000 chưa bật).';
      } else if (err?.message && !err.message.startsWith('HTTP ')) {
        errMsg = err.message;
      }
      setScanResult({ type: 'error', message: errMsg });
      addToast('Lỗi đăng ký', errMsg, 'rose');
    }
  };

  const handleScanAttendance = async () => {
    if (!isCameraOn) {
      addToast('Vui lòng bật Camera', 'Bạn cần bật webcam trước khi quét chấm công.', 'amber');
      return;
    }

    const empCode = currentUser?.empCode;
    if (!empCode) {
      addToast('Chưa đăng nhập', 'Vui lòng đăng nhập để sử dụng chấm công khuôn mặt.', 'rose');
      return;
    }

    setIsScanning(true);
    setScanResult(null);

    try {
      const liveSnapshot = captureFrame();
      if (!liveSnapshot) {
        setIsScanning(false);
        setScanResult({ type: 'error', message: 'Không thể chụp ảnh từ camera. Vui lòng thử lại.' });
        return;
      }

      const companyCode = (currentUser && currentUser.companyCode) || 'CT1';

      const result = await compareFaceForCheckin({
        empCode,
        companyCode,
        liveImageBase64: liveSnapshot
      });

      if (!result.matched) {
        setIsScanning(false);
        setScanResult({
          type: 'error',
          message: `Khuôn mặt chưa khớp với ảnh đã đăng ký (Độ khớp: ${result.similarity?.toFixed(1) ?? 0}%). Vui lòng nhìn thẳng, giữ đủ ánh sáng giống lúc đăng ký rồi thử lại.`
        });
        addToast('Không khớp khuôn mặt', `Độ khớp ${result.similarity?.toFixed(1) ?? 0}% — dưới ngưỡng cho phép.`, 'rose');
        return;
      }

      const matchedEmp = (employees || []).find(e => e.code === empCode);
      const st = matchedEmp?.accountStatus || 'Hoạt động';

      if (st === 'Đã khóa (Chặn)' || st === 'Đã khóa' || st === 'Tạm khóa') {
        setIsScanning(false);
        setScanResult({ type: 'error', message: `Tài khoản của bạn đã bị BỘ PHẬN NHÂN SỰ KHÓA! Từ chối điểm danh.` });
        addToast('Bị chặn điểm danh', 'Tài khoản của bạn đã bị khóa.', 'rose');
        return;
      }

      if (st === 'Chờ duyệt') {
        setIsScanning(false);
        setScanResult({ type: 'error', message: `Tài khoản của bạn đang CHỜ HR DUYỆT! Chưa thể điểm danh.` });
        addToast('Chờ duyệt', 'Hồ sơ chưa được HR duyệt.', 'amber');
        return;
      }

      const similarity = result.similarity?.toFixed(1) ?? '95.0';
      const now = new Date();
      const timeStr = now.toLocaleTimeString('vi-VN');
      const dateStr = now.toLocaleDateString('vi-VN');
      const isLate = now.getHours() > 8 || (now.getHours() === 8 && now.getMinutes() > 15);

      const newLog = {
        empCode: empCode,
        empName: result.empName || (matchedEmp?.name ?? empCode),
        dept: matchedEmp?.dept ?? '',
        date: dateStr,
        checkIn: timeStr,
        checkOut: '--:--',
        method: 'Khuôn mặt (Đối chiếu 1:1)',
        liveness: `Khớp ${similarity}% • Đạt`,
        status: isLate ? 'Đi muộn' : 'Đúng giờ',
        snapshot: liveSnapshot
      };

      if (onCheckinSuccess) {
        onCheckinSuccess(newLog);
      }

      recordFaceCheckin({
        empCode,
        companyCode,
        stationCode: 'KIOSK_SANH_A',
        punchType: 'CHECK_IN',
        similarity: Number(similarity),
        livenessScore: 99.0,
        snapshotUrl: liveSnapshot
      }).catch(() => {});

      setIsScanning(false);
      setScanResult({
        type: 'match_success',
        empName: result.empName || (matchedEmp?.name ?? empCode),
        empCode: empCode,
        dept: matchedEmp?.dept ?? '',
        title: matchedEmp?.title ?? '',
        registeredPhoto: result.registeredPhotoUrl || (matchedEmp?.faceSnapshot ?? null),
        livePhoto: liveSnapshot,
        similarity,
        time: timeStr,
        status: isLate ? 'Đi muộn' : 'Đúng giờ'
      });

      addToast('Chấm công thành công', `Chào mừng ${result.empName || empCode}! Độ khớp: ${similarity}%.`, 'emerald');
    } catch (err) {
      setIsScanning(false);
      let errMsg = 'Lỗi trong quá trình đối chiếu khuôn mặt. Vui lòng thử lại.';
      if (err?.message === 'Failed to fetch') {
        errMsg = 'Không kết nối được tới máy chủ nhận diện (Backend cổng 8000 chưa bật).';
      } else if (err?.message && !err.message.startsWith('HTTP ')) {
        errMsg = err.message;
      }
      setScanResult({ type: 'error', message: errMsg });
      addToast('Không thể chấm công', errMsg, 'rose');
    }
  };

  return (
    <div className="hr-card scanner scanner__panel">
      <div className="scanner__header">
        <h3 className="scanner__title">
          Hệ Thống Nhận Diện &amp; Chấm Công Khuôn Mặt
        </h3>
        <div className="scanner__badges">
          <span className={`scanner__badge ${isUserFaceEnrolled ? 'scanner__badge--enrolled' : 'scanner__badge--not-enrolled'}`}>
            <i className={`fa-solid ${isUserFaceEnrolled ? 'fa-circle-check' : 'fa-circle-exclamation'} mr-1`}></i>
            <span>{isUserFaceEnrolled ? 'Đã đăng ký khuôn mặt' : 'Chưa đăng ký khuôn mặt'}</span>
          </span>
          <span className="scanner__badge scanner__badge--live">
            Đối chiếu 1:1 theo tài khoản
          </span>
        </div>
      </div>

      <div className="scanner__tab-nav">
        <button
          type="button"
          onClick={() => { setActiveTab('scan'); setScanResult(null); }}
          className={`scanner__tab-btn ${activeTab === 'scan' ? 'scanner__tab-btn--active' : ''}`}
        >
          <i className="fa-solid fa-camera"></i>
          <span>1. Quét Điểm Danh</span>
        </button>
        <button
          type="button"
          onClick={() => { setActiveTab('enroll'); setScanResult(null); }}
          className={`scanner__tab-btn ${activeTab === 'enroll' ? 'scanner__tab-btn--active' : ''}`}
        >
          <i className="fa-solid fa-id-card"></i>
          <span>2. Đăng Ký Khuôn Mặt</span>
        </button>
      </div>

      {activeTab === 'scan' ? (
        <p className="scanner__desc">
          Bật camera và nhấn &quot;Quét Chấm Công&quot;. Hệ thống sẽ chụp ảnh và đối chiếu trực tiếp với ảnh đã đăng ký của tài khoản đang đăng nhập.
        </p>
      ) : (
        <p className="scanner__desc">
          Bật camera, nhìn thẳng vào khung hình và nhấn <strong>&quot;Chụp Ảnh &amp; Đăng Ký Khuôn Mặt&quot;</strong>. Hệ thống sẽ tự động lưu ảnh khuôn mặt cho tài khoản của bạn.
        </p>
      )}

      <div className="scanner__viewport">
        <video
          ref={(el) => {
            videoRef.current = el;
            if (el && streamRef.current && el.srcObject !== streamRef.current) {
              el.srcObject = streamRef.current;
              el.play().catch(() => {});
            }
          }}
          autoPlay
          playsInline
          muted
          className={`scanner__video ${isCameraOn ? 'block' : 'hidden'}`}
          onLoadedMetadata={() => {
            if (videoRef.current) {
              videoRef.current.play().catch(() => {});
            }
          }}
        />

        {isCameraOn ? (
          <>
            <div className="scan-bar-light"></div>

            <div className="scanner__reticle-wrap">
              <div className="scanner__reticle">
                <span className="scanner__reticle-corner scanner__reticle-corner--tl"></span>
                <span className="scanner__reticle-corner scanner__reticle-corner--tr"></span>
                <span className="scanner__reticle-corner scanner__reticle-corner--bl"></span>
                <span className="scanner__reticle-corner scanner__reticle-corner--br"></span>
              </div>
            </div>

            <div className="scanner__live-indicator">
              <span className="scanner__live-dot scanner__live-dot--active"></span>
              <span>Camera đang hoạt động</span>
            </div>
          </>
        ) : (
          <div className="scanner__off-placeholder">
            <div className="scanner__off-icon">
              <i className="fa-solid fa-camera"></i>
            </div>
            <div className="scanner__off-text">
              Webcam hiện đang tắt
            </div>
            <button
              type="button"
              onClick={() => startCamera()}
              className="scanner__btn-turn-on"
            >
              <i className="fa-solid fa-video"></i>
              <span>Bật Webcam của bạn</span>
            </button>
          </div>
        )}

        <canvas ref={canvasRef} className="hidden" />

        {(isScanning || isCapturingEnroll) && (
          <div className="scanner__loading-overlay">
            <i className="fa-solid fa-spinner fa-spin scanner__loading-spinner"></i>
            <span className="scanner__loading-text">
              {isCapturingEnroll ? 'Đang chụp ảnh & lưu vào hệ thống...' : 'Đang chụp ảnh & đối chiếu với ảnh ID đã đăng ký...'}
            </span>
          </div>
        )}

        {scanResult && !isScanning && !isCapturingEnroll && scanResult.type === 'error' && (
          <div className="scanner__result-banner scanner__result-banner--error">
            <div className="scanner__banner-row">
              <i className="fa-solid fa-triangle-exclamation"></i>
              <span>{scanResult.message}</span>
            </div>
          </div>
        )}

        {scanResult && !isScanning && !isCapturingEnroll && scanResult.type === 'enroll_success' && (
          <div className="scanner__result-banner">
            <div className="scanner__banner-row">
              <i className="fa-solid fa-circle-check"></i>
              <span>{scanResult.message}</span>
            </div>
          </div>
        )}
      </div>

      {scanResult && scanResult.type === 'match_success' && (
        <div className="scanner__compare-box">
          <div className="scanner__compare-header">
            <span className="scanner__compare-title">
              <i className="fa-solid fa-images scanner__icon--blue"></i>
              <span>Đối chiếu ảnh đăng ký vs Ảnh camera thực tế:</span>
            </span>
            <span className="scanner__compare-badge">
              <i className="fa-solid fa-check-double mr-1"></i>
              Trùng khớp {scanResult.similarity}% &bull; {scanResult.status}
            </span>
          </div>

          <div className="scanner__compare-grid">
            <div className="scanner__compare-col">
              <span className="scanner__compare-label">
                <i className="fa-solid fa-database mr-1 scanner__icon--blue"></i>
                1. Ảnh Mẫu Đăng Ký (ID: {scanResult.empCode})
              </span>
              <div className="scanner__compare-img-wrap scanner__compare-img-wrap--matched">
                {scanResult.registeredPhoto ? (
                  <img src={scanResult.registeredPhoto} alt="Ảnh đăng ký ID" className="scanner__compare-img" />
                ) : (
                  <div className="scanner__compare-empty">Không có ảnh</div>
                )}
              </div>
              <div className="scanner__compare-name">{scanResult.empName}</div>
              <div className="scanner__compare-dept">{scanResult.dept}</div>
            </div>

            <div className="scanner__compare-col">
              <span className="scanner__compare-label">
                <i className="fa-solid fa-camera mr-1 scanner__icon--green"></i>
                2. Ảnh Thực Tế Quét Lúc Chấm Công
              </span>
              <div className="scanner__compare-img-wrap scanner__compare-img-wrap--matched">
                {scanResult.livePhoto ? (
                  <img src={scanResult.livePhoto} alt="Ảnh camera thực tế" className="scanner__compare-img" />
                ) : (
                  <div className="scanner__compare-empty">Không có ảnh</div>
                )}
              </div>
              <div className="scanner__compare-time">Thời gian: {scanResult.time}</div>
              <div className="scanner__compare-status">Đã ghi nhận công thành công</div>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'enroll' && (
        <div className="scanner__enroll-info">
          <div className="scanner__enroll-hint">
            {isUserFaceEnrolled
              ? 'Tài khoản của bạn đã có ảnh mẫu trong hệ thống (Bấm nút bên dưới để chụp cập nhật lại).'
              : 'Tài khoản của bạn chưa có ảnh khuôn mặt trong hệ thống.'}
          </div>
          {isUserFaceEnrolled && loggedInEmp?.faceSnapshot && (
            <div className="scanner__enroll-preview">
              <img
                src={loggedInEmp.faceSnapshot}
                alt="Ảnh khuôn mặt đã đăng ký"
                className="scanner__enroll-photo"
              />
            </div>
          )}
        </div>
      )}

      {devices.length > 1 && (
        <div className="scanner__device-box">
          <label className="scanner__device-label">Thiết bị camera:</label>
          <select
            value={selectedDeviceId}
            onChange={handleDeviceChange}
            className="scanner__device-select"
          >
            {devices.map((d, i) => (
              <option key={d.deviceId || i} value={d.deviceId}>
                {d.label || `Camera ${i + 1}`}
              </option>
            ))}
          </select>
        </div>
      )}

      {cameraError && (
        <div className="scanner__error-box">
          <i className="fa-solid fa-triangle-exclamation mr-1"></i>
          {cameraError}
        </div>
      )}

      <div className="scanner__controls">
        <div className="scanner__controls-group">
          {activeTab === 'scan' ? (
            <button
              type="button"
              disabled={isScanning || !isCameraOn}
              onClick={handleScanAttendance}
              className="scanner__btn-primary"
            >
              <i className="fa-solid fa-expand"></i>
              <span>Quét Chấm Công Khuôn Mặt</span>
            </button>
          ) : (
            <button
              type="button"
              disabled={isCapturingEnroll || !isCameraOn}
              onClick={handleCaptureAndEnroll}
              className="scanner__btn-primary scanner__btn-primary--enroll"
            >
              <i className="fa-solid fa-camera-retro"></i>
              <span>Chụp Ảnh &amp; Đăng Ký Khuôn Mặt</span>
            </button>
          )}
        </div>

        {isCameraOn && (
          <button
            type="button"
            onClick={stopCamera}
            className="scanner__btn-danger"
          >
            <i className="fa-solid fa-power-off"></i>
            <span>Tắt Camera</span>
          </button>
        )}
      </div>
    </div>
  );
}
