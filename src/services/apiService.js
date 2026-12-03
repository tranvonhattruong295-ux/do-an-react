export const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000/api';

async function requestJson(path, options = {}) {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {})
    },
    ...options
  });
  if (!response.ok) {
    let message = `HTTP ${response.status}`;
    try {
      const errData = await response.json();
      if (errData && errData.detail) {
        message = typeof errData.detail === 'string' ? errData.detail : message;
      }
    } catch {}
    throw new Error(message);
  }
  return response.json();
}

export function fetchEmployees(companyCode = 'CT1') {
  return requestJson(`/employees?companyCode=${encodeURIComponent(companyCode)}`);
}

export function updateEmployeeStatus(empCode, accountStatus, companyCode = 'CT1') {
  return requestJson(`/employees/${encodeURIComponent(empCode)}/status?companyCode=${encodeURIComponent(companyCode)}`, {
    method: 'POST',
    body: JSON.stringify({ accountStatus })
  });
}

export function updateEmployeeProfile(empCode, payload, companyCode = 'CT1') {
  return requestJson(`/employees/${encodeURIComponent(empCode)}?companyCode=${encodeURIComponent(companyCode)}`, {
    method: 'PUT',
    body: JSON.stringify(payload)
  });
}

export function deleteEmployeeProfile(empCode, companyCode = 'CT1') {
  return requestJson(`/employees/${encodeURIComponent(empCode)}?companyCode=${encodeURIComponent(companyCode)}`, {
    method: 'DELETE'
  });
}

export function fetchFaceProfiles(companyCode = 'CT1') {
  return requestJson(`/face/profiles?companyCode=${encodeURIComponent(companyCode)}`);
}

export function enrollFaceProfile(payload) {
  return requestJson('/face/enroll', {
    method: 'POST',
    body: JSON.stringify(payload)
  });
}

export function recordFaceCheckin(payload) {
  return requestJson('/attendance/checkin', {
    method: 'POST',
    body: JSON.stringify(payload)
  });
}

export function fetchAttendanceLogs(companyCode = 'CT1') {
  return requestJson(`/attendance/logs?companyCode=${encodeURIComponent(companyCode)}`);
}

export function fetchRequests(companyCode = 'CT1') {
  return requestJson(`/requests?companyCode=${encodeURIComponent(companyCode)}`);
}

export function createRequest(payload) {
  return requestJson('/requests', {
    method: 'POST',
    body: JSON.stringify(payload)
  });
}

export function approveRequest(requestId, payload, companyCode = 'CT1') {
  return requestJson(`/requests/${encodeURIComponent(requestId)}/approve?companyCode=${encodeURIComponent(companyCode)}`, {
    method: 'POST',
    body: JSON.stringify(payload)
  });
}

export function compareFaceForCheckin(payload) {
  return requestJson('/face/compare', {
    method: 'POST',
    body: JSON.stringify(payload)
  });
}

export async function exportAttendanceExcel(payload, companyCode = 'CT1') {
  const response = await fetch(`${API_BASE_URL}/attendance/export?companyCode=${encodeURIComponent(companyCode)}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(payload)
  });
  if (!response.ok) {
    throw new Error(`HTTP ${response.status}`);
  }
  return response.blob();
}
