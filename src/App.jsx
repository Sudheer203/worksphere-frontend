import { useEffect, useState } from "react";
import axios from "axios";
import { Capacitor } from "@capacitor/core";
import {
  LayoutDashboard,
  Users,
  GraduationCap,
  ClipboardList,
  FileCheck,
  BarChart3,
  FileText,
  Bell,
  LogOut,
  Menu,
  RefreshCw,
  BriefcaseBusiness,
  CheckCircle2,
  Clock3,
  AlertCircle,
  Send,
  Save,
  CalendarDays,
  Target,
  Plus,
  Search,
  X,
} from "lucide-react";
import "./App.css";

const API = "https://worksphere-backend-nap8.onrender.com/api";

const getStoredUser = () => {
  try {
    return JSON.parse(localStorage.getItem("worksphereUser"));
  } catch {
    return null;
  }
};

const getAuthHeaders = () => ({
  Authorization: `Bearer ${localStorage.getItem("worksphereToken")}`,
});

function App() {
  const [user, setUser] = useState(getStoredUser);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loginError, setLoginError] = useState("");
  const [loginLoading, setLoginLoading] = useState(false);

  const [activePage, setActivePage] = useState("Dashboard");
  const [sidebarOpen, setSidebarOpen] = useState(true);

  // Android app layout setup
  useEffect(() => {
    if (Capacitor.isNativePlatform()) {
      document.documentElement.classList.add("native-app");
      setSidebarOpen(false);
    }

    return () => {
      document.documentElement.classList.remove("native-app");
    };
  }, []);

  const [dashboard, setDashboard] = useState(null);
  const [dashboardLoading, setDashboardLoading] = useState(false);
  const [dashboardError, setDashboardError] = useState("");

  const [employees, setEmployees] = useState([]);
  const [interns, setInterns] = useState([]);
  const [membersLoading, setMembersLoading] = useState(false);
  const [memberSearch, setMemberSearch] = useState("");

  const [showAddMember, setShowAddMember] = useState(false);
  const [memberForm, setMemberForm] = useState({
    name: "",
    email: "",
    password: "",
    role: "employee",
    phone: "",
  });

  // Employee / Intern task states
  const [myTasks, setMyTasks] = useState([]);
  const [myTasksLoading, setMyTasksLoading] = useState(false);
  const [myTasksError, setMyTasksError] = useState("");
  const [taskDrafts, setTaskDrafts] = useState({});
  const [savingTaskId, setSavingTaskId] = useState(null);
  const [submittingTaskId, setSubmittingTaskId] = useState(null);

  // ----------------------------------
  // LOGIN
  // ----------------------------------

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoginError("");
    setLoginLoading(true);

    try {
      const response = await axios.post(`${API}/auth/login`, {
        email,
        password,
      });

      const token = response.data.token || response.data.accessToken;

      const loggedInUser = response.data.user || response.data.data?.user;

      if (!token || !loggedInUser) {
        throw new Error("Invalid login response from server.");
      }

      localStorage.setItem("worksphereToken", token);
      localStorage.setItem("worksphereUser", JSON.stringify(loggedInUser));

      setUser(loggedInUser);
      setActivePage("Dashboard");
    } catch (err) {
      setLoginError(
        err.response?.data?.message ||
          err.message ||
          "Login failed. Please check your details.",
      );
    } finally {
      setLoginLoading(false);
    }
  };

  // ----------------------------------
  // LOGOUT
  // ----------------------------------

  const handleLogout = () => {
    localStorage.removeItem("worksphereToken");
    localStorage.removeItem("worksphereUser");

    setUser(null);
    setDashboard(null);
    setMyTasks([]);
    setActivePage("Dashboard");
  };

  // ----------------------------------
  // ADMIN DASHBOARD
  // ----------------------------------

  const fetchDashboard = async () => {
    setDashboardLoading(true);
    setDashboardError("");

    try {
      const response = await axios.get(`${API}/analytics/dashboard`, {
        headers: getAuthHeaders(),
      });

      setDashboard(response.data.dashboard);
    } catch (err) {
      setDashboardError(
        err.response?.data?.message || "Unable to load dashboard.",
      );
    } finally {
      setDashboardLoading(false);
    }
  };

  // ----------------------------------
  // ADMIN EMPLOYEES
  // ----------------------------------

  const fetchEmployees = async () => {
    setMembersLoading(true);

    try {
      const response = await axios.get(`${API}/admin/employees`, {
        headers: getAuthHeaders(),
      });

      setEmployees(response.data.employees || []);
    } catch (err) {
      alert(err.response?.data?.message || "Unable to load employees.");
    } finally {
      setMembersLoading(false);
    }
  };

  // ----------------------------------
  // ADMIN INTERNS
  // ----------------------------------

  const fetchInterns = async () => {
    setMembersLoading(true);

    try {
      const response = await axios.get(`${API}/admin/interns`, {
        headers: getAuthHeaders(),
      });

      setInterns(response.data.interns || []);
    } catch (err) {
      alert(err.response?.data?.message || "Unable to load interns.");
    } finally {
      setMembersLoading(false);
    }
  };

  // ----------------------------------
  // ADD EMPLOYEE / INTERN
  // ----------------------------------

  const handleAddMember = async (e) => {
    e.preventDefault();

    try {
      await axios.post(`${API}/admin/members`, memberForm, {
        headers: getAuthHeaders(),
      });

      alert(
        memberForm.role === "employee"
          ? "Employee added successfully!"
          : "Intern added successfully!",
      );

      setShowAddMember(false);

      setMemberForm({
        name: "",
        email: "",
        password: "",
        role: activePage === "Interns" ? "intern" : "employee",
        phone: "",
      });

      if (memberForm.role === "employee") {
        fetchEmployees();
      } else {
        fetchInterns();
      }
    } catch (err) {
      alert(err.response?.data?.message || "Unable to add member.");
    }
  };

  // ----------------------------------
  // ACTIVATE / DEACTIVATE MEMBER
  // ----------------------------------

  const handleMemberStatus = async (member) => {
    const newStatus = !member.isActive;

    try {
      await axios.patch(
        `${API}/admin/members/${member._id}/status`,
        { isActive: newStatus },
        { headers: getAuthHeaders() },
      );

      if (activePage === "Employees") {
        fetchEmployees();
      } else {
        fetchInterns();
      }
    } catch (err) {
      alert(err.response?.data?.message || "Unable to update member status.");
    }
  };

  // ----------------------------------
  // EMPLOYEE / INTERN TASKS
  // ----------------------------------

  const fetchMyTasks = async () => {
    setMyTasksLoading(true);
    setMyTasksError("");

    try {
      const response = await axios.get(`${API}/member/tasks/my-tasks`, {
        headers: getAuthHeaders(),
      });

      const tasks = response.data.tasks || [];

      setMyTasks(tasks);

      const drafts = {};

      tasks.forEach((task) => {
        drafts[task.taskId] = {
          progress: task.myProgress ?? 0,
          workDescription: task.workDescription || "",
          completionNote: task.completionNote || "",
        };
      });

      setTaskDrafts(drafts);
    } catch (err) {
      setMyTasksError(
        err.response?.data?.message || "Unable to load your assigned tasks.",
      );
    } finally {
      setMyTasksLoading(false);
    }
  };

  const updateDraft = (taskId, field, value) => {
    setTaskDrafts((previous) => ({
      ...previous,
      [taskId]: {
        ...previous[taskId],
        [field]: value,
      },
    }));
  };

  const handleUpdateMyTask = async (task) => {
    const draft = taskDrafts[task.taskId];

    if (!draft) return;

    setSavingTaskId(task.taskId);

    try {
      await axios.patch(
        `${API}/member/tasks/${task.taskId}/progress`,
        {
          progress: Number(draft.progress),
          workDescription: draft.workDescription,
        },
        { headers: getAuthHeaders() },
      );

      alert("Task progress updated successfully!");
      await fetchMyTasks();
    } catch (err) {
      alert(err.response?.data?.message || "Unable to update task progress.");
    } finally {
      setSavingTaskId(null);
    }
  };

  const handleSubmitMyTask = async (task) => {
    const draft = taskDrafts[task.taskId];

    if (!draft?.completionNote?.trim()) {
      alert("Please enter a completion note.");
      return;
    }

    if (Number(draft.progress) !== 100) {
      alert("Complete 100% of the task before submitting.");
      return;
    }

    setSubmittingTaskId(task.taskId);

    try {
      await axios.post(
        `${API}/member/tasks/${task.taskId}/submit`,
        { completionNote: draft.completionNote },
        { headers: getAuthHeaders() },
      );

      alert("Task submitted for Admin approval!");
      await fetchMyTasks();
    } catch (err) {
      alert(err.response?.data?.message || "Unable to submit task.");
    } finally {
      setSubmittingTaskId(null);
    }
  };

  // ----------------------------------
  // LOAD DATA
  // ----------------------------------

  useEffect(() => {
    if (!user) return;

    if (user.role === "admin") {
      if (activePage === "Dashboard") {
        fetchDashboard();
      }

      if (activePage === "Employees") {
        fetchEmployees();
      }

      if (activePage === "Interns") {
        fetchInterns();
      }
    }

    if (["employee", "intern"].includes(user.role)) {
      fetchMyTasks();
    }
  }, [user, activePage]);

  // ----------------------------------
  // LOGIN SCREEN
  // ----------------------------------

  if (!user) {
    return (
      <div className="login-page">
        <div className="login-card">
          <div className="brand-logo">W</div>

          <h1>WorkSphere</h1>
          <p>Smart Team & Work Management</p>

          <form onSubmit={handleLogin}>
            <label>Email Address</label>
            <input
              type="email"
              placeholder="Enter your email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />

            <label>Password</label>
            <input
              type="password"
              placeholder="Enter your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />

            {loginError && <div className="error-message">{loginError}</div>}

            <button
              className="login-button"
              type="submit"
              disabled={loginLoading}
            >
              {loginLoading ? "Signing in..." : "Login"}
            </button>
          </form>

          <p className="login-footer">SQ Technologies</p>
        </div>
      </div>
    );
  }

  // ----------------------------------
  // EMPLOYEE / INTERN WORKSPACE
  // ----------------------------------

  if (["employee", "intern"].includes(user.role)) {
    const totalTasks = myTasks.length;

    const completedTasks = myTasks.filter(
      (task) => task.approvalStatus === "approved",
    ).length;

    const pendingTasks = myTasks.filter(
      (task) => task.myStatus === "pending" || task.myProgress === 0,
    ).length;

    const inProgressTasks = myTasks.filter(
      (task) => task.myProgress > 0 && task.myProgress < 100,
    ).length;

    const pendingApproval = myTasks.filter(
      (task) => task.approvalStatus === "pending-review",
    ).length;

    const memberMenu = [
      {
        name: "Dashboard",
        icon: LayoutDashboard,
      },
      {
        name: "My Tasks",
        icon: ClipboardList,
      },
      {
        name: "Daily Updates",
        icon: CalendarDays,
      },
      {
        name: "Notifications",
        icon: Bell,
      },
    ];

    return (
      <div className="app-layout">
        <aside className={`sidebar ${sidebarOpen ? "" : "collapsed"}`}>
          <div className="sidebar-brand">
            <div className="brand-logo">W</div>
            {sidebarOpen && <span>WorkSphere</span>}
          </div>

          <div className="sidebar-section">
            {sidebarOpen && <small>WORKSPACE</small>}

            {memberMenu.map((item) => {
              const Icon = item.icon;

              return (
                <button
                  key={item.name}
                  className={`menu-item ${
                    activePage === item.name ? "active" : ""
                  }`}
                  onClick={() => {
                    setActivePage(item.name);
                    setSidebarOpen(false);
                  }}
                >
                  <Icon size={19} />
                  {sidebarOpen && <span>{item.name}</span>}
                </button>
              );
            })}
          </div>

          <button className="menu-item logout-menu" onClick={handleLogout}>
            <LogOut size={19} />
            {sidebarOpen && <span>Logout</span>}
          </button>
        </aside>

        <main className="main-area">
          <header className="topbar">
            <div className="topbar-left">
              <button
                className="icon-button"
                onClick={() => setSidebarOpen(!sidebarOpen)}
              >
                <Menu size={21} />
              </button>

              <h2>
                {activePage === "Dashboard" ? "My Dashboard" : activePage}
              </h2>
            </div>

            <div className="topbar-user">
              <div className="user-avatar">
                {user.name?.charAt(0)?.toUpperCase() || "U"}
              </div>

              <div>
                <strong>{user.name}</strong>
                <small>{user.role === "intern" ? "Intern" : "Employee"}</small>
              </div>

              <button
                className="icon-button"
                onClick={handleLogout}
                title="Logout"
              >
                <LogOut size={19} />
              </button>
            </div>
          </header>

          <section className="content">
            {activePage === "Dashboard" && (
              <>
                <div className="page-heading">
                  <div>
                    <h1>Welcome, {user.name}!</h1>
                    <p>Track your assigned work and daily progress.</p>
                  </div>

                  <button className="secondary-button" onClick={fetchMyTasks}>
                    <RefreshCw size={16} />
                    Refresh
                  </button>
                </div>

                <div className="stats-grid">
                  <StatCard
                    title="Assigned Tasks"
                    value={totalTasks}
                    icon={<ClipboardList />}
                  />

                  <StatCard
                    title="Pending Tasks"
                    value={pendingTasks}
                    icon={<Clock3 />}
                  />

                  <StatCard
                    title="In Progress"
                    value={inProgressTasks}
                    icon={<Target />}
                  />

                  <StatCard
                    title="Approved Tasks"
                    value={completedTasks}
                    icon={<CheckCircle2 />}
                  />
                </div>

                <div className="section-heading">
                  <div>
                    <h2>My Assigned Tasks</h2>
                    <p>Update your work progress below.</p>
                  </div>
                </div>

                {pendingApproval > 0 && (
                  <div className="info-banner">
                    <Clock3 size={19} />
                    You have {pendingApproval} task(s) waiting for Admin
                    approval.
                  </div>
                )}

                <TaskList
                  tasks={myTasks}
                  loading={myTasksLoading}
                  error={myTasksError}
                  drafts={taskDrafts}
                  updateDraft={updateDraft}
                  onSave={handleUpdateMyTask}
                  onSubmit={handleSubmitMyTask}
                  savingTaskId={savingTaskId}
                  submittingTaskId={submittingTaskId}
                />
              </>
            )}

            {activePage === "My Tasks" && (
              <>
                <div className="page-heading">
                  <div>
                    <h1>My Tasks</h1>
                    <p>View and update your assigned tasks.</p>
                  </div>

                  <button className="secondary-button" onClick={fetchMyTasks}>
                    <RefreshCw size={16} />
                    Refresh
                  </button>
                </div>

                <TaskList
                  tasks={myTasks}
                  loading={myTasksLoading}
                  error={myTasksError}
                  drafts={taskDrafts}
                  updateDraft={updateDraft}
                  onSave={handleUpdateMyTask}
                  onSubmit={handleSubmitMyTask}
                  savingTaskId={savingTaskId}
                  submittingTaskId={submittingTaskId}
                />
              </>
            )}

            {activePage === "Daily Updates" && (
              <div className="empty-state">
                <CalendarDays size={42} />
                <h2>Daily Updates</h2>
                <p>Daily update screen will be connected in the next step.</p>
              </div>
            )}

            {activePage === "Notifications" && (
              <div className="empty-state">
                <Bell size={42} />
                <h2>Notifications</h2>
                <p>Your task and approval notifications will appear here.</p>
              </div>
            )}
          </section>
        </main>
      </div>
    );
  }

  // ----------------------------------
  // ADMIN WORKSPACE
  // ----------------------------------

  const adminMenu = [
    { name: "Dashboard", icon: LayoutDashboard },
    { name: "Employees", icon: Users },
    { name: "Interns", icon: GraduationCap },
    { name: "Tasks", icon: ClipboardList },
    { name: "Daily Updates", icon: CalendarDays },
    { name: "Approvals", icon: FileCheck },
    { name: "Analytics", icon: BarChart3 },
    { name: "Reports", icon: FileText },
    { name: "Notifications", icon: Bell },
  ];

  const teamStats = dashboard?.teamStatistics || {};
  const taskStats = dashboard?.taskStatistics || {};
  const performance = dashboard?.performance || {};

  const visibleMembers = (
    activePage === "Employees" ? employees : interns
  ).filter((member) =>
    `${member.name} ${member.email}`
      .toLowerCase()
      .includes(memberSearch.toLowerCase()),
  );

  return (
    <div className="app-layout">
      <aside className={`sidebar ${sidebarOpen ? "" : "collapsed"}`}>
        <div className="sidebar-brand">
          <div className="brand-logo">W</div>
          {sidebarOpen && <span>WorkSphere</span>}
        </div>

        <div className="sidebar-section">
          {sidebarOpen && <small>MAIN MENU</small>}

          {adminMenu.map((item) => {
            const Icon = item.icon;

            return (
              <button
                key={item.name}
                className={`menu-item ${
                  activePage === item.name ? "active" : ""
                }`}
                onClick={() => {
                  setActivePage(item.name);
                  setMemberSearch("");
                  setSidebarOpen(false);
                }}
              >
                <Icon size={19} />
                {sidebarOpen && <span>{item.name}</span>}
              </button>
            );
          })}
        </div>

        <button className="menu-item logout-menu" onClick={handleLogout}>
          <LogOut size={19} />
          {sidebarOpen && <span>Logout</span>}
        </button>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <div className="topbar-left">
            <button
              className="icon-button"
              onClick={() => setSidebarOpen(!sidebarOpen)}
            >
              <Menu size={21} />
            </button>

            <h2>{activePage}</h2>
          </div>

          <div className="topbar-user">
            <div className="user-avatar">
              {user.name?.charAt(0)?.toUpperCase() || "A"}
            </div>

            <div>
              <strong>{user.name}</strong>
              <small>Administrator</small>
            </div>

            <button
              className="icon-button"
              onClick={handleLogout}
              title="Logout"
            >
              <LogOut size={19} />
            </button>
          </div>
        </header>

        <section className="content">
          {activePage === "Dashboard" && (
            <>
              <div className="page-heading">
                <div>
                  <h1>Admin Dashboard</h1>
                  <p>Welcome back, {user.name}. Here's your team overview.</p>
                </div>

                <button className="secondary-button" onClick={fetchDashboard}>
                  <RefreshCw size={16} />
                  Refresh
                </button>
              </div>

              {dashboardError && (
                <div className="error-message">{dashboardError}</div>
              )}

              {dashboardLoading ? (
                <div className="loading-state">Loading dashboard...</div>
              ) : (
                <>
                  <div className="stats-grid">
                    <StatCard
                      title="Total Employees"
                      value={teamStats.totalEmployees ?? 0}
                      icon={<Users />}
                    />

                    <StatCard
                      title="Total Interns"
                      value={teamStats.totalInterns ?? 0}
                      icon={<GraduationCap />}
                    />

                    <StatCard
                      title="Total Tasks"
                      value={taskStats.totalTasks ?? 0}
                      icon={<ClipboardList />}
                    />

                    <StatCard
                      title="Completed Tasks"
                      value={taskStats.completedTasks ?? 0}
                      icon={<CheckCircle2 />}
                    />
                  </div>

                  <div className="dashboard-grid">
                    <div className="panel">
                      <div className="panel-heading">
                        <div>
                          <h2>Task Overview</h2>
                          <p>Current task distribution</p>
                        </div>
                      </div>

                      <div className="overview-list">
                        <OverviewRow
                          label="Pending Tasks"
                          value={taskStats.pendingTasks}
                        />

                        <OverviewRow
                          label="In Progress"
                          value={taskStats.inProgressTasks}
                        />

                        <OverviewRow
                          label="Completed"
                          value={taskStats.completedTasks}
                        />

                        <OverviewRow
                          label="Individual Tasks"
                          value={taskStats.individualTasks}
                        />

                        <OverviewRow
                          label="Group Tasks"
                          value={taskStats.groupTasks}
                        />
                      </div>
                    </div>

                    <div className="panel performance-panel">
                      <h2>Team Performance</h2>
                      <p>Overall team progress</p>

                      <div
                        className="progress-circle"
                        style={{
                          "--progress": `${
                            performance.overallTeamProgress || 0
                          }%`,
                        }}
                      >
                        <div>
                          <strong>
                            {performance.overallTeamProgress || 0}%
                          </strong>
                          <small>Progress</small>
                        </div>
                      </div>

                      <p className="performance-caption">
                        Total assignments: {performance.totalAssignments || 0}
                      </p>
                    </div>
                  </div>

                  <div className="panel">
                    <div className="panel-heading">
                      <div>
                        <h2>Team Performance</h2>
                        <p>Individual member progress</p>
                      </div>
                    </div>

                    <div className="table-container">
                      <table>
                        <thead>
                          <tr>
                            <th>Member</th>
                            <th>Role</th>
                            <th>Assigned</th>
                            <th>Completed</th>
                            <th>Average Progress</th>
                          </tr>
                        </thead>

                        <tbody>
                          {(performance.individualPerformance || []).map(
                            (member) => (
                              <tr key={member.userId}>
                                <td>
                                  <strong>{member.name}</strong>
                                  <small className="table-email">
                                    {member.email}
                                  </small>
                                </td>

                                <td>
                                  <span className="role-badge">
                                    {member.role}
                                  </span>
                                </td>

                                <td>{member.assignedTasks}</td>
                                <td>{member.completedTasks}</td>

                                <td>
                                  <div className="table-progress">
                                    <div className="progress-track">
                                      <div
                                        className="progress-fill"
                                        style={{
                                          width: `${
                                            member.averageProgress || 0
                                          }%`,
                                        }}
                                      />
                                    </div>

                                    <strong>
                                      {member.averageProgress || 0}%
                                    </strong>
                                  </div>
                                </td>
                              </tr>
                            ),
                          )}

                          {!performance.individualPerformance?.length && (
                            <tr>
                              <td colSpan="5">
                                No performance data available.
                              </td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </>
              )}
            </>
          )}

          {(activePage === "Employees" || activePage === "Interns") && (
            <>
              <div className="page-heading">
                <div>
                  <h1>
                    {activePage === "Employees"
                      ? "Manage Employees"
                      : "Manage Interns"}
                  </h1>

                  <p>Manage your team members and account status.</p>
                </div>

                <button
                  className="primary-button"
                  onClick={() => {
                    setMemberForm({
                      name: "",
                      email: "",
                      password: "",
                      role: activePage === "Employees" ? "employee" : "intern",
                      phone: "",
                    });

                    setShowAddMember(true);
                  }}
                >
                  <Plus size={17} />
                  Add {activePage === "Employees" ? "Employee" : "Intern"}
                </button>
              </div>

              <div className="stats-grid">
                <StatCard
                  title={
                    activePage === "Employees"
                      ? "Total Employees"
                      : "Total Interns"
                  }
                  value={
                    activePage === "Employees"
                      ? employees.length
                      : interns.length
                  }
                  icon={
                    activePage === "Employees" ? <Users /> : <GraduationCap />
                  }
                />

                <StatCard
                  title="Active Members"
                  value={
                    (activePage === "Employees" ? employees : interns).filter(
                      (m) => m.isActive,
                    ).length
                  }
                  icon={<CheckCircle2 />}
                />

                <StatCard
                  title="Inactive Members"
                  value={
                    (activePage === "Employees" ? employees : interns).filter(
                      (m) => !m.isActive,
                    ).length
                  }
                  icon={<AlertCircle />}
                />
              </div>

              <div className="panel">
                <div className="panel-heading">
                  <div>
                    <h2>
                      {activePage === "Employees"
                        ? "Employee List"
                        : "Intern List"}
                    </h2>
                    <p>View and manage registered members.</p>
                  </div>

                  <div className="search-box">
                    <Search size={17} />

                    <input
                      placeholder="Search members..."
                      value={memberSearch}
                      onChange={(e) => setMemberSearch(e.target.value)}
                    />
                  </div>
                </div>

                {membersLoading ? (
                  <div className="loading-state">Loading members...</div>
                ) : (
                  <div className="table-container">
                    <table>
                      <thead>
                        <tr>
                          <th>Name</th>
                          <th>Email</th>
                          <th>Phone</th>
                          <th>Status</th>
                          <th>Action</th>
                        </tr>
                      </thead>

                      <tbody>
                        {visibleMembers.map((member) => (
                          <tr key={member._id}>
                            <td>
                              <strong>{member.name}</strong>
                            </td>

                            <td>{member.email}</td>
                            <td>{member.phone || "—"}</td>

                            <td>
                              <span
                                className={`status-badge ${
                                  member.isActive
                                    ? "status-approved"
                                    : "status-rejected"
                                }`}
                              >
                                {member.isActive ? "Active" : "Inactive"}
                              </span>
                            </td>

                            <td>
                              <button
                                className="small-action-button"
                                onClick={() => handleMemberStatus(member)}
                              >
                                {member.isActive ? "Deactivate" : "Activate"}
                              </button>
                            </td>
                          </tr>
                        ))}

                        {!visibleMembers.length && (
                          <tr>
                            <td colSpan="5">No members found.</td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              {showAddMember && (
                <div className="modal-overlay">
                  <div className="modal-card">
                    <div className="modal-heading">
                      <h2>
                        Add{" "}
                        {memberForm.role === "employee" ? "Employee" : "Intern"}
                      </h2>

                      <button
                        className="icon-button"
                        onClick={() => setShowAddMember(false)}
                      >
                        <X size={20} />
                      </button>
                    </div>

                    <form onSubmit={handleAddMember}>
                      <label>Full Name</label>
                      <input
                        value={memberForm.name}
                        onChange={(e) =>
                          setMemberForm({
                            ...memberForm,
                            name: e.target.value,
                          })
                        }
                        required
                      />

                      <label>Email</label>
                      <input
                        type="email"
                        value={memberForm.email}
                        onChange={(e) =>
                          setMemberForm({
                            ...memberForm,
                            email: e.target.value,
                          })
                        }
                        required
                      />

                      <label>Password</label>
                      <input
                        type="password"
                        value={memberForm.password}
                        onChange={(e) =>
                          setMemberForm({
                            ...memberForm,
                            password: e.target.value,
                          })
                        }
                        required
                      />

                      <label>Phone</label>
                      <input
                        value={memberForm.phone}
                        onChange={(e) =>
                          setMemberForm({
                            ...memberForm,
                            phone: e.target.value,
                          })
                        }
                      />

                      <label>Role</label>
                      <select
                        value={memberForm.role}
                        onChange={(e) =>
                          setMemberForm({
                            ...memberForm,
                            role: e.target.value,
                          })
                        }
                      >
                        <option value="employee">Employee</option>
                        <option value="intern">Intern</option>
                      </select>

                      <div className="modal-actions">
                        <button
                          type="button"
                          className="secondary-button"
                          onClick={() => setShowAddMember(false)}
                        >
                          Cancel
                        </button>

                        <button type="submit" className="primary-button">
                          Add Member
                        </button>
                      </div>
                    </form>
                  </div>
                </div>
              )}
            </>
          )}

          {!["Dashboard", "Employees", "Interns"].includes(activePage) && (
            <div className="empty-state">
              <BriefcaseBusiness size={42} />
              <h2>{activePage}</h2>
              <p>This module is ready for frontend implementation.</p>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}

// ==================================
// REUSABLE STAT CARD
// ==================================

function StatCard({ title, value, icon }) {
  return (
    <div className="stat-card">
      <div className="stat-icon">{icon}</div>

      <div>
        <p>{title}</p>
        <h2>{value ?? 0}</h2>
      </div>
    </div>
  );
}

// ==================================
// DASHBOARD OVERVIEW ROW
// ==================================

function OverviewRow({ label, value }) {
  return (
    <div className="overview-row">
      <span>{label}</span>
      <strong>{value ?? 0}</strong>
    </div>
  );
}

// ==================================
// EMPLOYEE / INTERN TASK LIST
// ==================================

function TaskList({
  tasks,
  loading,
  error,
  drafts,
  updateDraft,
  onSave,
  onSubmit,
  savingTaskId,
  submittingTaskId,
}) {
  if (loading) {
    return <div className="loading-state">Loading your tasks...</div>;
  }

  if (error) {
    return <div className="error-message">{error}</div>;
  }

  if (!tasks.length) {
    return (
      <div className="empty-state">
        <ClipboardList size={42} />
        <h2>No Tasks Assigned</h2>
        <p>Your assigned tasks will appear here.</p>
      </div>
    );
  }

  return (
    <div className="task-list">
      {tasks.map((task) => {
        const draft = drafts[task.taskId] || {
          progress: task.myProgress || 0,
          workDescription: task.workDescription || "",
          completionNote: task.completionNote || "",
        };

        const locked = ["approved", "pending-review"].includes(
          task.approvalStatus,
        );

        return (
          <div className="task-card" key={task.taskId}>
            <div className="task-card-heading">
              <div>
                <h2>{task.title}</h2>
                <p>{task.description}</p>
              </div>

              <span
                className={`priority-badge priority-${(
                  task.priority || "medium"
                ).toLowerCase()}`}
              >
                {task.priority || "Medium"}
              </span>
            </div>

            <div className="task-meta">
              <span>
                <CalendarDays size={15} />
                Deadline:{" "}
                {task.deadline
                  ? new Date(task.deadline).toLocaleDateString()
                  : "Not specified"}
              </span>

              <span>Assigned by: {task.assignedBy?.name || "Admin"}</span>
            </div>

            <div className="task-progress-heading">
              <strong>My Progress</strong>
              <strong>{draft.progress}%</strong>
            </div>

            <div className="progress-track task-progress-track">
              <div
                className="progress-fill"
                style={{
                  width: `${Number(draft.progress)}%`,
                }}
              />
            </div>

            <label>Update Progress (0–100%)</label>

            <input
              type="range"
              min="0"
              max="100"
              value={draft.progress}
              disabled={locked}
              onChange={(e) =>
                updateDraft(task.taskId, "progress", Number(e.target.value))
              }
            />

            <label>Work Description</label>

            <textarea
              rows="3"
              placeholder="Describe the work you have completed..."
              value={draft.workDescription}
              disabled={locked}
              onChange={(e) =>
                updateDraft(task.taskId, "workDescription", e.target.value)
              }
            />

            {!locked && (
              <button
                className="primary-button"
                disabled={savingTaskId === task.taskId}
                onClick={() => onSave(task)}
              >
                <Save size={16} />
                {savingTaskId === task.taskId ? "Saving..." : "Save Progress"}
              </button>
            )}

            {Number(draft.progress) === 100 && !locked && (
              <div className="submit-section">
                <h3>Submit Completed Task</h3>

                <label>Completion Note</label>

                <textarea
                  rows="3"
                  placeholder="Explain what you completed..."
                  value={draft.completionNote}
                  onChange={(e) =>
                    updateDraft(task.taskId, "completionNote", e.target.value)
                  }
                />

                <button
                  className="success-button"
                  disabled={submittingTaskId === task.taskId}
                  onClick={() => onSubmit(task)}
                >
                  <Send size={16} />
                  {submittingTaskId === task.taskId
                    ? "Submitting..."
                    : "Submit for Admin Approval"}
                </button>
              </div>
            )}

            <div className="approval-section">
              <strong>Approval Status</strong>

              <span
                className={`status-badge ${
                  task.approvalStatus === "approved"
                    ? "status-approved"
                    : task.approvalStatus === "rejected"
                      ? "status-rejected"
                      : task.approvalStatus === "pending-review"
                        ? "status-pending"
                        : "status-neutral"
                }`}
              >
                {(task.approvalStatus || "not-submitted").replaceAll("-", " ")}
              </span>
            </div>

            {task.adminReviewNote && (
              <div className="review-note">
                <strong>Admin Feedback</strong>
                <p>{task.adminReviewNote}</p>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

export default App;
