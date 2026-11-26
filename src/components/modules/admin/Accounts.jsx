import React from 'react';
import { useAuth } from '../../../context/AuthContext';
import { ROLES } from '../../../config/roles';

export default function Accounts() {
  const { employees, setEmployees, setUsers, addToast } = useAuth();

  const handleRoleChange = (idx, newRole) => {
    const targetEmp = employees[idx];
    if (targetEmp.code === 'AD001') {
      addToast('Cảnh báo bảo mật', 'Tài khoản Quản trị viên tối cao AD001 là duy nhất và cố định.', 'amber');
      return;
    }
    const updated = [...employees];
    updated[idx].role = newRole;
    setEmployees(updated);

    setUsers(prev => prev.map(u => {
      if (u.code === targetEmp.code || (u.email && u.email.toLowerCase() === (targetEmp.email || '').toLowerCase())) {
        return { ...u, role: newRole };
      }
      return u;
    }));

    addToast('Admin cập nhật phân quyền', `Đã phân quyền "${ROLES[newRole]?.name}" cho ${targetEmp.name}.`, 'emerald');
  };

  return (
    <div className="hr-card hr-panel admin-accounts">
      <div className="admin-accounts__header">
        <h3 className="admin-accounts__title">Quản Lý Tài Khoản & Phân Quyền Vai Trò (RBAC)</h3>
        <p className="admin-accounts__desc">
          Quyền hạn độc quyền của Quản trị viên (Admin): Cấp phát thẩm quyền Quản lý, HR và Nhân viên cho nhân sự toàn công ty.
        </p>
      </div>

      <div className="admin-accounts__banner">
        <div className="admin-accounts__banner-text">
          <i className="fa-solid fa-shield-halved admin-accounts__shield-icon"></i>
          <span><strong>Chính sách hệ thống:</strong> Chỉ có duy nhất 1 Quản trị viên tối cao (AD001). Cán bộ đăng ký mới là Nhân viên, Admin có quyền nâng cấp lên Quản lý hoặc HR.</span>
        </div>
        <span className="admin-accounts__total">Tổng: {employees.length} tài khoản</span>
      </div>

      <div className="hr-table-wrap">
        <table className="hr-table">
          <thead>
            <tr>
              <th>Mã NV</th>
              <th>Tên tài khoản</th>
              <th>Phòng ban</th>
              <th>Vai trò gán quyền</th>
              <th>Trạng thái</th>
            </tr>
          </thead>
          <tbody>
            {employees.map((e, idx) => (
              <tr key={idx}>
                <td className="hr-table__code hr-table__code--amber">{e.code}</td>
                <td>
                  <div className="hr-table__name">{e.name}</div>
                  <div className="hr-table__sub">{e.email}</div>
                </td>
                <td className="hr-table__text">{e.dept}</td>
                <td>
                  {e.code === 'AD001' ? (
                    <span className="admin-accounts__crown-badge">
                      <i className="fa-solid fa-crown admin-accounts__crown-icon"></i>
                      <span>4. Quản trị viên Tối cao (Duy nhất)</span>
                    </span>
                  ) : (
                    <select 
                      value={e.role} 
                      onChange={(evt) => handleRoleChange(idx, evt.target.value)}
                      className="admin-accounts__select"
                    >
                      <option value="employee">1. Nhân viên</option>
                      <option value="manager">2. Người Quản lý</option>
                      <option value="hr">3. Bộ phận Nhân sự (HR)</option>
                    </select>
                  )}
                </td>
                <td>
                  <span className="hr-badge hr-badge--emerald">
                    Hoạt động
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
