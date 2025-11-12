import React, { useState, useEffect } from "react";
import { FiPlus, FiCheck, FiTrash2, FiEdit2, FiUsers, FiList, FiCheckCircle } from "react-icons/fi";
import API from "../api";
import { useNavigate } from "react-router-dom";

function Dashboard() {
  const [tasks, setTasks] = useState([]);
  const [users, setUsers] = useState([]);
  const [newTask, setNewTask] = useState({ title: "", assignedTo: "", priority: "medium" });
  const [activeFilter, setActiveFilter] = useState("all");
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchUserData = async () => {
      try {
        const token = localStorage.getItem("token");
        if (!token) {
          navigate("/login");
          return;
        }

        // Fetch user profile to check role
        const userRes = await API.get("/auth/me");
        setIsAdmin(userRes.data.role === "admin");

        // Fetch tasks
        const tasksRes = await API.get("/tasks");
        setTasks(tasksRes.data);

        // If admin, fetch users for assignment
        if (userRes.data.role === "admin") {
          const usersRes = await API.get("/users");
          setUsers(usersRes.data);
        }
      } catch (err) {
        console.error("Error fetching data:", err);
        if (err.response?.status === 401) {
          localStorage.removeItem("token");
          navigate("/login");
        }
      } finally {
        setLoading(false);
      }
    };

    fetchUserData();
  }, [navigate]);

  const handleTaskSubmit = async (e) => {
    e.preventDefault();
    try {
      const res = await API.post("/tasks", newTask);
      setTasks([...tasks, res.data]);
      setNewTask({ title: "", assignedTo: "", priority: "medium" });
    } catch (err) {
      console.error("Error creating task:", err);
    }
  };

  const toggleTaskStatus = async (taskId) => {
    try {
      const task = tasks.find(t => t._id === taskId);
      const res = await API.patch(`/tasks/${taskId}`, { 
        completed: !task.completed 
      });
      setTasks(tasks.map(t => t._id === taskId ? res.data : t));
    } catch (err) {
      console.error("Error updating task:", err);
    }
  };

  const deleteTask = async (taskId) => {
    if (!window.confirm("Are you sure you want to delete this task?")) return;
    
    try {
      await API.delete(`/tasks/${taskId}`);
      setTasks(tasks.filter(t => t._id !== taskId));
    } catch (err) {
      console.error("Error deleting task:", err);
    }
  };

  const filteredTasks = tasks.filter(task => {
    if (activeFilter === "active") return !task.completed;
    if (activeFilter === "completed") return task.completed;
    return true;
  });

  if (loading) {
    return <div className="loading">Loading...</div>;
  }

  return (
    <div className="app-container">
      <header className="app-header">
        <h1>{isAdmin ? 'Admin' : 'My'} Dashboard</h1>
        <p>Welcome back! {isAdmin ? 'Manage tasks and users' : 'View and update your tasks'}</p>
      </header>

      <main className="main-content">
        {isAdmin && (
          <div className="task-input-container">
            <form onSubmit={handleTaskSubmit} className="task-form">
              <input
                type="text"
                name="title"
                value={newTask.title}
                onChange={(e) => setNewTask({...newTask, title: e.target.value})}
                placeholder="Task title..."
                className="task-input"
                required
              />
              <select
                name="assignedTo"
                value={newTask.assignedTo}
                onChange={(e) => setNewTask({...newTask, assignedTo: e.target.value})}
                className="task-select"
                required
              >
                <option value="">Assign to...</option>
                {users.map(user => (
                  <option key={user._id} value={user._id}>
                    {user.name} ({user.role})
                  </option>
                ))}
              </select>
              <select
                name="priority"
                value={newTask.priority}
                onChange={(e) => setNewTask({...newTask, priority: e.target.value})}
                className="task-select"
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </select>
              <button type="submit" className="add-button">
                <FiPlus />
              </button>
            </form>
          </div>
        )}


        <div className="task-filters">
          <button 
            className={`filter-button ${activeFilter === 'all' ? 'active' : ''}`}
            onClick={() => setActiveFilter('all')}
          >
            <FiList /> All Tasks
          </button>
          <button 
            className={`filter-button ${activeFilter === 'active' ? 'active' : ''}`}
            onClick={() => setActiveFilter('active')}
          >
            <FiCheck /> Active
          </button>
          <button 
            className={`filter-button ${activeFilter === 'completed' ? 'active' : ''}`}
            onClick={() => setActiveFilter('completed')}
          >
            <FiCheckCircle /> Completed
          </button>
          {isAdmin && (
            <button 
              className={`filter-button`}
              onClick={() => navigate('/users')}
            >
              <FiUsers /> Manage Users
            </button>
          )}
        </div>

        <div className="task-list">
          {filteredTasks.length > 0 ? (
            filteredTasks.map(task => (
              <div key={task._id} className={`task-item ${task.completed ? 'completed' : ''}`}>
                <div className="task-content">
                  <button 
                    className={`checkbox ${task.completed ? 'checked' : ''}`}
                    onClick={() => toggleTaskStatus(task._id)}
                    disabled={!isAdmin && task.assignedTo !== localStorage.getItem('userId')}
                  >
                    {task.completed && <FiCheck />}
                  </button>
                  <div className="task-details">
                    <span className="task-text">{task.title}</span>
                    <div className="task-meta">
                      <span className="task-assignee">
                        {task.assignedTo?.name || 'Unassigned'}
                      </span>
                      <span className={`priority-tag ${task.priority}`}>
                        {task.priority}
                      </span>
                      <span className="task-date">
                        {new Date(task.createdAt).toLocaleDateString()}
                      </span>
                    </div>
                  </div>
                </div>
                {(isAdmin || task.assignedTo?._id === localStorage.getItem('userId')) && (
                  <div className="task-actions">
                    <button 
                      className="action-button delete"
                      onClick={() => deleteTask(task._id)}
                      disabled={!isAdmin}
                    >
                      <FiTrash2 />
                    </button>
                  </div>
                )}
              </div>
            ))
          ) : (
            <div className="empty-state">
              <p>No tasks found. {isAdmin ? 'Create a new task' : 'You have no tasks assigned'}.</p>
            </div>
          )}
        </div>

        <div className="task-stats">
          <p>{tasks.filter(t => !t.completed).length} tasks remaining</p>
          {isAdmin && (
            <button 
              className="clear-completed"
              onClick={async () => {
                if (window.confirm("Clear all completed tasks?")) {
                  try {
                    await API.delete('/tasks/completed');
                    setTasks(tasks.filter(task => !task.completed));
                  } catch (err) {
                    console.error("Error clearing completed tasks:", err);
                  }
                }
              }}
            >
              Clear completed
            </button>
          )}
        </div>
      </main>
    </div>
  );
}

export default Dashboard;
