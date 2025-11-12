import React, { useEffect, useState } from "react";
import { FiPlus, FiTrash2, FiEdit2, FiSave, FiX } from "react-icons/fi";
import { useNavigate } from "react-router-dom";
import API from "../api";

const SAMPLE_EMPLOYEES = [
  { _id: "sample-1", name: "Alice Smith", email: "alice@example.com", department: "Engineering", position: "Software Engineer", salary: 90000, status: "active", __sample: true },
  { _id: "sample-2", name: "Bob Johnson", email: "bob@example.com", department: "HR", position: "HR Manager", salary: 75000, status: "active", __sample: true },
  { _id: "sample-3", name: "Carol Lee", email: "carol@example.com", department: "Finance", position: "Accountant", salary: 68000, status: "active", __sample: true },
  { _id: "sample-4", name: "David Kim", email: "david@example.com", department: "Engineering", position: "DevOps Engineer", salary: 95000, status: "inactive", __sample: true },
  { _id: "sample-5", name: "Eva Brown", email: "eva@example.com", department: "Marketing", position: "Marketing Specialist", salary: 62000, status: "active", __sample: true },
];

function Employees() {
  const [employees, setEmployees] = useState([]);
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);
  const [newEmp, setNewEmp] = useState({ name: "", email: "", department: "", position: "", salary: "", status: "active" });
  const [editingId, setEditingId] = useState(null);
  const [editForm, setEditForm] = useState({ name: "", email: "", department: "", position: "", salary: "", status: "active" });
  const [departmentFilter, setDepartmentFilter] = useState("");
  const [notice, setNotice] = useState(null);
  const navigate = useNavigate();

  const formatCurrency = (v) => {
    const num = Number(v || 0);
    try {
      return new Intl.NumberFormat(undefined, { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(num);
    } catch (_) {
      return `$${num.toLocaleString()}`;
    }
  };

  useEffect(() => {
    const init = async () => {
      try {
        const token = localStorage.getItem("token");
        if (!token) {
          navigate("/login");
          return;
        }
        const me = await API.get("/auth/me");
        const role = me.data?.user?.role;
        setIsAdmin(role === "admin");
        const res = await API.get("/employees");
        const list = Array.isArray(res.data) ? res.data : [];
        setEmployees(list.length ? list : SAMPLE_EMPLOYEES);
      } catch (err) {
        if (err.response?.status === 401) {
          localStorage.removeItem("token");
          navigate("/login");
        } else {
          setEmployees(SAMPLE_EMPLOYEES);
        }
      } finally {
        setLoading(false);
      }
    };
    init();
  }, [navigate]);

  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(null), 3500);
    return () => clearTimeout(timer);
  }, [notice]);

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      const payload = { ...newEmp, salary: Number(newEmp.salary) };
      if (Number.isNaN(payload.salary)) {
        setNotice({ type: "error", message: "Salary must be numeric." });
        return;
      }

      const res = await API.post("/employees", payload);
      setEmployees([res.data, ...employees]);
      setNewEmp({ name: "", email: "", department: "", position: "", salary: "", status: "active" });
      setNotice({ type: "success", message: "Employee added." });
    } catch (err) {
      setNotice({
        type: "error",
        message: err.response?.data?.message || err.response?.data?.errors?.[0]?.msg || "Failed to create employee",
      });
    }
  };

  const startEdit = (emp) => {
    setEditingId(emp._id);
    setEditForm({
      name: emp.name || "",
      email: emp.email || "",
      department: emp.department || "",
      position: emp.position || "",
      salary: emp.salary?.toString() || "",
      status: emp.status || "active",
    });
  };

  const saveEdit = async (id) => {
    try {
      const target = employees.find((e) => e._id === id);
      if (!target) return;

      const payload = { ...editForm, salary: Number(editForm.salary) };
      if (Number.isNaN(payload.salary)) {
        setNotice({ type: "error", message: "Salary must be a number." });
        return;
      }

      const res = await API.put(`/employees/${id}`, payload);
      setEmployees(employees.map((e) => (e._id === id ? res.data : e)));
      setEditingId(null);
      setNotice({ type: "success", message: "Employee updated." });
    } catch (err) {
      setNotice({
        type: "error",
        message: err.response?.data?.message || err.response?.data?.errors?.[0]?.msg || "Failed to update employee",
      });
    }
  };

  const cancelEdit = () => setEditingId(null);

  const removeEmployee = async (id) => {
    if (!window.confirm("Delete this employee?")) return;
    try {
      const target = employees.find((e) => e._id === id);
      if (!target) return;

      await API.delete(`/employees/${id}`);
      setEmployees(employees.filter((e) => e._id !== id));
      setNotice({ type: "success", message: "Employee deleted." });
    } catch (err) {
      setNotice({ type: "error", message: "Failed to delete employee" });
    }
  };
  const departments = Array.from(new Set(employees.map((e) => e.department).filter(Boolean)));
  const visibleEmployees = departmentFilter ? employees.filter((e) => e.department === departmentFilter) : employees;
  const canManage = isAdmin;

  if (loading) {
    return <div className="loading">Loading...</div>;
  }

  return (
    <div className="app-container">
      <header className="app-header">
        <h1>Employee Management</h1>
        <p>{isAdmin ? "Admins can create, edit, and delete employees" : "View-only access"}</p>
      </header>

      <main className="dashboard-grid">
        <section className="dashboard-primary">
          {notice && (
            <div className={`notice ${notice.type}`} role="status">
              {notice.message}
            </div>
          )}

          {canManage && (
            <div className="task-input-container">
              <form onSubmit={handleCreate} className="task-form">
                <input className="task-input" placeholder="Name" value={newEmp.name} onChange={(e) => setNewEmp({ ...newEmp, name: e.target.value })} required />
                <input className="task-input" placeholder="Email" type="email" value={newEmp.email} onChange={(e) => setNewEmp({ ...newEmp, email: e.target.value })} required />
                <input className="task-input" placeholder="Department" value={newEmp.department} onChange={(e) => setNewEmp({ ...newEmp, department: e.target.value })} required />
                <input className="task-input" placeholder="Position" value={newEmp.position} onChange={(e) => setNewEmp({ ...newEmp, position: e.target.value })} required />
                <input className="task-input" placeholder="Salary" type="number" min="0" value={newEmp.salary} onChange={(e) => setNewEmp({ ...newEmp, salary: e.target.value })} required />
                <select className="task-select" value={newEmp.status} onChange={(e) => setNewEmp({ ...newEmp, status: e.target.value })}>
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                </select>
                <button type="submit" className="add-button" title="Add employee">
                  <FiPlus size={16} />
                  <span>Add Employee</span>
                </button>
              </form>
            </div>
          )}

          <div className="task-input-container">
            <select className="task-select" value={departmentFilter} onChange={(e) => setDepartmentFilter(e.target.value)}>
              <option value="">All Departments</option>
              {departments.map((d) => (
                <option key={d} value={d}>{d}</option>
              ))}
            </select>
          </div>

          <div className="employee-table-wrapper">
            {visibleEmployees.length === 0 ? (
              <div className="empty-state">
                <p>No employees found.</p>
              </div>
            ) : (
              <table className="employee-table">
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Email</th>
                    <th>Department</th>
                    <th>Position</th>
                    <th>Salary</th>
                    <th>Status</th>
                    {isAdmin && <th className="text-right">Actions</th>}
                  </tr>
                </thead>
                <tbody>
                  {visibleEmployees.map((emp) => (
                    <tr key={emp._id}>
                      <td data-label="Name">
                        {editingId === emp._id ? (
                          <input value={editForm.name} onChange={(e) => setEditForm({ ...editForm, name: e.target.value })} />
                        ) : (
                          emp.name
                        )}
                      </td>
                      <td data-label="Email">
                        {editingId === emp._id ? (
                          <input type="email" value={editForm.email} onChange={(e) => setEditForm({ ...editForm, email: e.target.value })} />
                        ) : (
                          emp.email
                        )}
                      </td>
                      <td data-label="Department">
                        {editingId === emp._id ? (
                          <input value={editForm.department} onChange={(e) => setEditForm({ ...editForm, department: e.target.value })} />
                        ) : (
                          emp.department
                        )}
                      </td>
                      <td data-label="Position">
                        {editingId === emp._id ? (
                          <input value={editForm.position} onChange={(e) => setEditForm({ ...editForm, position: e.target.value })} />
                        ) : (
                          emp.position
                        )}
                      </td>
                      <td data-label="Salary">
                        {editingId === emp._id ? (
                          <input type="number" min="0" value={editForm.salary} onChange={(e) => setEditForm({ ...editForm, salary: e.target.value })} />
                        ) : (
                          formatCurrency(emp.salary)
                        )}
                      </td>
                      <td data-label="Status">
                        {editingId === emp._id ? (
                          <select value={editForm.status} onChange={(e) => setEditForm({ ...editForm, status: e.target.value })}>
                            <option value="active">Active</option>
                            <option value="inactive">Inactive</option>
                          </select>
                        ) : (
                          <span className={`status-badge ${emp.status}`}>{emp.status}</span>
                        )}
                      </td>
                      {canManage && (
                        <td data-label="Actions" className="text-right">
                            {editingId === emp._id ? (
                              <div className="task-actions">
                                <button className="action-button" onClick={() => saveEdit(emp._id)} title="Save"><FiSave /></button>
                                <button className="action-button delete" onClick={cancelEdit} title="Cancel"><FiX /></button>
                              </div>
                            ) : (
                              <div className="task-actions">
                                <button className="action-button" onClick={() => startEdit(emp)} title="Edit"><FiEdit2 /></button>
                                <button className="action-button delete" onClick={() => removeEmployee(emp._id)} title="Delete"><FiTrash2 /></button>
                              </div>
                            )}
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </section>

        <aside className="dashboard-aside">
          <div className="aside-card">
            <h2>At a Glance</h2>
            <ul>
              <li><span>Total Employees</span><strong>{employees.length}</strong></li>
              <li><span>Active</span><strong>{employees.filter((e) => e.status === "active").length}</strong></li>
              <li><span>Inactive</span><strong>{employees.filter((e) => e.status === "inactive").length}</strong></li>
            </ul>
          </div>

          <div className="aside-card">
            <h3>Departments</h3>
            <div className="tag-cloud">
              {departments.length === 0 ? (
                <span className="tag muted">No data</span>
              ) : (
                departments.map((dept) => (
                  <span key={dept} className="tag">{dept}</span>
                ))
              )}
            </div>
          </div>

          <div className="aside-card">
            <h3>Tips</h3>
            <p>Use the filters to focus on a single department, or tap a row to edit salary and status inline.</p>
          </div>
        </aside>
      </main>
    </div>
  );
}

export default Employees;

