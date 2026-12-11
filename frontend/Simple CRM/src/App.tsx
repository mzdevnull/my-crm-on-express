import { useUserList } from "./useUserList";
import { API_URL } from './api';
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import "./App.css";
import Login from "./login";
import Register from "./register";
import TeamMembers from "./TeamMembers";
import Projects from "./Projects";
import Tasks from "./Tasks";
import Settings from "./Settings";
import Finance from "./Finance";
import StoragePage from "./Storage";
import ThemeToggle, { type Theme } from "./ThemeToggle";
import "./theme.css";
interface Client {
  id: number;
  name: string;
  company: string;
  email: string;
}
interface User {
  username: string;
  email?: string;
}
interface ProjectSummary {
  id: number;
  title: string;
  status: string;
}
interface TaskSummary {
  total: number;
  active: number;
  waiting: number;
  completed: number;
}

function CreateTeamDialog({ onClose }: { onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const { users, failed } = useUserList("/users");

  useEffect(() => {
    const element = dialog.current!;
    element.showModal();
    return () => element.close();
  }, []);

  return (
    <dialog ref={dialog} className="client-modal team-dialog" aria-labelledby="team-title"
      onCancel={onClose}>
      <div className="modal-header">
        <div><h2 id="team-title">Create Team</h2><p>Workspace users</p></div>
        <button type="button" className="close-button" aria-label="Close" onClick={onClose}>×</button>
      </div>
      {failed ? <p role="alert">Couldn’t load users.</p>
        : users === null ? <p role="status">Loading users…</p>
        : users.length === 0 ? <p>No users found.</p>
        : <ul className="team-users">{users.map(user => <li key={user.id}>{user.username}</li>)}</ul>}
    </dialog>
  );
}

function App() {
  const [theme, setTheme] = useState<Theme>(() => {
    const savedTheme = localStorage.getItem("northstar-theme");
    if (savedTheme === "light" || savedTheme === "dark") return savedTheme;

    try {
      const settings = JSON.parse(localStorage.getItem("crm_settings") ?? "{}");
      return String(settings.theme).toLowerCase() === "dark" ? "dark" : "light";
    } catch {
      return "light";
    }
  });
  const [clients, setClients] = useState<Client[]>([]);
  const [projects, setProjects] = useState<ProjectSummary[]>([]);
  const [taskSummary, setTaskSummary] = useState<TaskSummary>({ total: 0, active: 0, waiting: 0, completed: 0 });
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [showRegister, setShowRegister] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [currentPage, setCurrentPage] = useState<"team" | "dashboard" | "clients" | "projects" | "tasks" | "finance" | "storage" | "settings">("dashboard");
  const [isTeamOpen, setIsTeamOpen] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [name, setName] = useState("");
  const [company, setCompany] = useState("");
  const [email, setEmail] = useState("");
  const [editingClientId, setEditingClientId] = useState<number | null>(null);
  const [isEditOpen, setIsEditOpen] = useState(false);

  useLayoutEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem("northstar-theme", theme);
    try {
      const settings = JSON.parse(localStorage.getItem("crm_settings") ?? "{}");
      localStorage.setItem("crm_settings", JSON.stringify({ ...settings, theme: theme === "dark" ? "Dark" : "Light" }));
    } catch {
      localStorage.setItem("crm_settings", JSON.stringify({ theme: theme === "dark" ? "Dark" : "Light" }));
    }
  }, [theme]);

  function toggleTheme() {
    setTheme((current) => current === "dark" ? "light" : "dark");
  }

  useEffect(() => {
    if (!isLoggedIn) return;
    const token = localStorage.getItem("token");
    const headers = { Authorization: `Bearer ${token}` };

    fetch(`${API_URL}/clients`, { headers })
      .then((response) => response.ok ? response.json() : [])
      .then((data: Client[]) => setClients(data))
      .catch((error) => console.error("Failed to load clients:", error));

    fetch(`${API_URL}/projects`, { headers })
      .then((response) => response.ok ? response.json() : [])
      .then((data: ProjectSummary[]) => setProjects(data))
      .catch((error) => console.error("Failed to load projects:", error));

    fetch(`${API_URL}/tasks`, { headers })
      .then((response) => response.ok ? response.json() : [])
      .then((data: Array<{ status: string }>) => setTaskSummary({
        total: data.length,
        active: data.filter((task) => task.status === "In progress").length,
        waiting: data.filter((task) => task.status === "To do").length,
        completed: data.filter((task) => task.status === "Completed").length,
      }))
      .catch((error) => console.error("Failed to load task summary:", error));
  }, [isLoggedIn, currentPage]);

  function loginUser(userData: User) {
    localStorage.setItem("username", userData.username);
    localStorage.setItem("email", userData.email ?? "");
    setUser(userData);
    setIsLoggedIn(true);
  }

  if (!isLoggedIn || !user) {
    if (showRegister) {
      return (
        <Register
          theme={theme}
          onToggleTheme={toggleTheme}
          onSwitchToLogin={() => setShowRegister(false)}
          onResult={() => undefined}
          onLogin={(userData) => {
            loginUser(userData);
            setShowRegister(false);
          }}
        />
      );
    }

    return (
      <Login
        theme={theme}
        onToggleTheme={toggleTheme}
        onLogin={(userData) => {
          loginUser(userData);
        }}
        onSwitchToRegister={() => setShowRegister(true)}
      />
    );
  }
  async function addClient(e: React.FormEvent) {
    e.preventDefault();
    const token = localStorage.getItem("token");
    try {
      const body = { name, company, email };
      const response = await fetch(`${API_URL}/clients`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(body),
      });

      const responseText = await response.text();
      let data;
      try {
        data = JSON.parse(responseText);
      } catch {
        console.error("[5] Server returned invalid JSON");
        return;
      }
      if (!response.ok) {
        console.error("[ERROR] Server error:", data);
        return;
      }

      setClients((prev) => [...prev, data.savedClient]);

      setName("");
      setCompany("");
      setEmail("");
      setIsOpen(false);



    } catch (error) {
      console.error("[FETCH ERROR]", error);
    }
  }

  async function deleteClient(clientId: number) {
    try {
      const token = localStorage.getItem("token");

      const response = await fetch(`${API_URL}/clients/${clientId}`, {
        method: "DELETE",
        headers: {
          "Authorization": `Bearer ${token}`,
        },
      });

      const data = await response.json();

      if (!response.ok) {
        console.error("Delete error:", data);
        return;
      }

      setClients((prev) =>
        prev.filter((client) => client.id !== clientId)
      );

      console.log("Client deleted successfully!");
    } catch (error) {
      console.error("Fetch error:", error);
    }
  }
  async function updateClient(clientId: number) {
    const token = localStorage.getItem("token");

    const response = await fetch(`${API_URL}/clients/${clientId}`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ name, company, email }),
    });

    if (!response.ok) {
      console.error("Update failed");
      return;
    }

    const updatedClient = await response.json();

    setClients((prev) =>
      prev.map((client) =>
        client.id === clientId ? updatedClient : client
      )
    );

    setIsEditOpen(false);
  }
  function changeClientData(clientId: number) {
    const client = clients.find((c) => c.id === clientId);

    if (!client) return;

    setEditingClientId(clientId);
    setName(client.name);
    setCompany(client.company);
    setEmail(client.email);
    setIsEditOpen(true);
  }

  let workspacePrefs: { language: string; theme: string } = { language: "English", theme: theme === "dark" ? "Dark" : "Light" };
  try {
    workspacePrefs = { ...workspacePrefs, ...JSON.parse(localStorage.getItem("crm_settings") ?? "{}"), theme: theme === "dark" ? "Dark" : "Light" };
  } catch {
    // Use the visible defaults when saved preferences cannot be read.
  }

  return (
    <div className="dashboard">

      {/* SIDEBAR */}
      <aside className="dashboard-sidebar">

        <div className="dashboard-logo">
          <span className="logo-icon">N</span>
          <span>NORTHSTAR</span>
        </div>

        <div className="workspace-selector">
          <div className="workspace-icon">N</div>
          <div>
            <strong>Nexus workspace</strong>
            <small>Personal workspace</small>
          </div>
          <span className="workspace-arrow">⌄</span>
        </div>

        <div className="sidebar-section">
          <p className="sidebar-label">WORKSPACE</p>

          <nav className="sidebar-nav">
            <div
              className={`sidebar-link ${currentPage === "dashboard" ? "active" : ""}`}
              onClick={() => setCurrentPage("dashboard")}
            >
              <span>▦</span>
              Dashboard
            </div>

            <button type="button" className={`sidebar-link team-nav ${currentPage === "team" ? "active" : ""}`}
              aria-current={currentPage === "team" ? "page" : undefined} onClick={() => setCurrentPage("team")}>
              <span aria-hidden="true">♧</span> Team Members
            </button>

            <div
              className={`sidebar-link ${currentPage === "clients" ? "active" : ""}`}
              onClick={() => setCurrentPage("clients")}
            >
              <span>♧</span>
              Clients
            </div>

            <div
              className={`sidebar-link ${currentPage === "projects" ? "active" : ""}`}
              onClick={() => setCurrentPage("projects")}
            >
              <span>▣</span>
              Projects
            </div>

            <div
              className={`sidebar-link ${currentPage === "tasks" ? "active" : ""}`}
              onClick={() => setCurrentPage("tasks")}
            >
              <span>✓</span>
              Tasks
            </div>

            <div
              className={`sidebar-link ${currentPage === "finance" ? "active" : ""}`}
              onClick={() => setCurrentPage("finance")}
            >
              <span>◷</span>
              Finance
            </div>

            <div
              className={`sidebar-link storage-link ${currentPage === "storage" ? "active" : ""}`}
              onClick={() => setCurrentPage("storage")}
            >
              <span>◫</span>
              Storage
            </div>
          </nav>
        </div>

        <div className="sidebar-section">
          <p className="sidebar-label">PREFERENCES</p>

          <nav className="sidebar-nav">
            <div
              className={`sidebar-link ${currentPage === "settings" ? "active" : ""}`}
              onClick={() => setCurrentPage("settings")}
            >
              <span>⚙</span>
              Settings
            </div>
          </nav>
        </div>

        <div className="sidebar-profile">
          <div className="profile-avatar">{user?.username.charAt(0).toUpperCase()}</div>

          <div className="profile-info">
            <strong>{user?.username}</strong>
            <small>Workspace admin</small>
          </div>

          <span className="profile-menu">•••</span>
        </div>

      </aside>


      {/* MAIN CONTENT */}
      <main className="dashboard-main">

        {/* HEADER */}
        <header className="dashboard-header">

          <div className="breadcrumb">
          {currentPage === "team" ? <button className="team-workspace-link" onClick={() => setCurrentPage("dashboard")}>Workspace</button> : "Workspace"} <span>/</span> {currentPage === "team" ? "Team Members" : currentPage === "projects" ? "Projects" : currentPage === "clients" ? "Clients" : currentPage === "tasks" ? "Tasks" : currentPage === "finance" ? "Finance" : currentPage === "storage" ? "Storage" : currentPage === "settings" ? "Settings" : "Dashboard"}
          </div>

          <div className="header-actions">
            <ThemeToggle theme={theme} onToggle={toggleTheme} />
            <button className="notification-button">♧</button>

            <div className="header-user">
              <div className="header-avatar">{user?.username.charAt(0).toUpperCase()}</div>
              <span>{user?.username}</span>
            </div>

            <button
              className="logout-button"
              onClick={() => {
                setIsLoggedIn(false);
                setUser(null);
                setClients([]);
                setProjects([]);
                localStorage.removeItem("token");
                localStorage.removeItem("email");
                localStorage.removeItem("username");
              }}
            >
              Logout
            </button>
          </div>

        </header>


        {/* CONTENT */}
        <div key={currentPage} className="page-transition">
        {currentPage === "team" ? (
          <TeamMembers />
        ) : currentPage === "projects" ? (
          <Projects />
        ) : currentPage === "tasks" ? (
          <Tasks />
        ) : currentPage === "finance" ? (
          <Finance />
        ) : currentPage === "storage" ? (
          <StoragePage />
        ) : currentPage === "settings" ? (
          <Settings theme={theme} onThemeChange={setTheme} />
        ) : currentPage === "clients" || currentPage === "dashboard" ? (
          <section className="dashboard-content">

            {/* WELCOME */}
            <div className="dashboard-welcome">

              <div>
                <span className="welcome-label">{currentPage === "dashboard" ? "OVERVIEW" : "CLIENT MANAGEMENT"}</span>
                <h1>{currentPage === "dashboard" ? `Good morning, ${user?.username}` : "Clients"}</h1>
                <p>{currentPage === "dashboard" ? "Here's what's happening with your workspace today." : "Manage your client relationships."}</p>
              </div>

              <div className="dashboard-actions">
                {currentPage === "dashboard" && (
                  <button type="button" className="team-mobile-link" onClick={() => setCurrentPage("team")}>Team Members</button>
                )}
                {currentPage === "dashboard" && (
                  <button type="button" className="add-client-button" onClick={() => setIsTeamOpen(true)}>
                    Create Team
                  </button>
                )}
                <button
                  className="add-client-button"
                  onClick={() => setIsOpen(true)}
                >
                  <span>+</span>
                  Add client
                </button>
              </div>
              {isTeamOpen && currentPage === "dashboard" && <CreateTeamDialog onClose={() => setIsTeamOpen(false)} />}

            </div>


            {/* STATISTICS */}
            {currentPage === "dashboard" && (
              <div className="dashboard-overview-cards">
                <button className="dashboard-overview-card" type="button" onClick={() => setCurrentPage("clients")}>
                  <span className="dashboard-overview-icon blue">♧</span>
                  <span className="dashboard-overview-label">Clients</span>
                  <strong>{clients.length}</strong>
                  <small>{clients.length ? `${clients.length} client record${clients.length === 1 ? "" : "s"}` : "No clients yet"}</small>
                  {clients.length > 0 && <span className="dashboard-overview-detail">Latest: {clients[clients.length - 1].name}</span>}
                </button>

                <button className="dashboard-overview-card" type="button" onClick={() => setCurrentPage("projects")}>
                  <span className="dashboard-overview-icon purple">▣</span>
                  <span className="dashboard-overview-label">Projects</span>
                  <strong>{projects.length}</strong>
                  <small>{projects.filter((project) => project.status === "In progress").length} in progress</small>
                  <span className="dashboard-overview-detail">Open project list →</span>
                </button>

                <button className="dashboard-overview-card" type="button" onClick={() => setCurrentPage("tasks")}>
                  <span className="dashboard-overview-icon green">✓</span>
                  <span className="dashboard-overview-label">Tasks</span>
                  <strong>{taskSummary.total}</strong>
                  <small>{taskSummary.active} in progress · {taskSummary.waiting} to do</small>
                  <span className="dashboard-overview-detail">{taskSummary.completed} completed</span>
                </button>

                <button className="dashboard-overview-card" type="button" onClick={() => setCurrentPage("settings")}>
                  <span className="dashboard-overview-icon amber">⚙</span>
                  <span className="dashboard-overview-label">Settings</span>
                  <strong className="dashboard-overview-value">{workspacePrefs.language}</strong>
                  <small>{workspacePrefs.theme} theme</small>
                  <span className="dashboard-overview-detail">Workspace preferences →</span>
                </button>

                <div className="dashboard-overview-card dashboard-overview-static">
                  <span className="dashboard-overview-icon slate">◷</span>
                  <span className="dashboard-overview-label">Finance</span>
                  <strong className="dashboard-overview-value">No records</strong>
                  <small>Finance tracking is not set up</small>
                  <span className="dashboard-overview-detail">No finance data available</span>
                </div>
              </div>
            )}


            {/* MAIN GRID */}
            {currentPage === "clients" && <div className="dashboard-grid clients-only-grid">

              {/* CLIENTS */}
              <div className="dashboard-panel clients-panel">

                <div className="panel-header">

                  <div>
                    <h2>My clients</h2>
                    <p>Manage your client relationships.</p>
                  </div>

                  <button
                    className="view-all-button"
                    onClick={() => setIsOpen(true)}
                  >
                    + Add client
                  </button>

                </div>


                {clients.length === 0 ? (

                  <div className="clients-empty">

                    <div className="empty-icon">♧</div>

                    <h3>No clients yet</h3>

                    <p>
                      Your client list is empty.
                      Add your first client to get started.
                    </p>

                    <button onClick={() => setIsOpen(true)}>
                      + Add your first client
                    </button>

                  </div>

                ) : (

                  <div className="clients-table-wrapper">

                    <table className="clients-table">

                      <thead>
                        <tr>
                          <th>Client</th>
                          <th>Company</th>
                          <th>Email</th>
                          <th>Action</th>
                        </tr>
                      </thead>

                      <tbody>

                        {clients.map((client) => (

                          <tr key={client.id}>

                            <td>
                              <div className="client-name">
                                <div className="client-avatar">
                                  {client.name?.charAt(0).toUpperCase()}
                                </div>

                                <strong>{client.name}</strong>
                              </div>
                            </td>

                            <td>{client.company}</td>

                            <td>{client.email}</td>

                            <td>
                              <button
                                className="delete-button"
                                onClick={() => deleteClient(client.id)}
                              >
                                Delete
                              </button>
                              <button onClick={() => changeClientData(client.id)}>
                                Edit
                              </button>


                              {isEditOpen && (
                                <div className="modal-overlay">
                                  <div className="client-modal">

                                    <div className="modal-header">
                                      <h2>Edit client</h2>

                                      <button
                                        type="button"
                                        onClick={() => setIsEditOpen(false)}
                                      >
                                        ×
                                      </button>
                                    </div>

                                    <form
                                      onSubmit={(e) => {
                                        e.preventDefault();

                                        if (editingClientId !== null) {
                                          updateClient(editingClientId);
                                        }
                                      }}
                                    >
                                      <label>Name</label>
                                      <input
                                        value={name}
                                        onChange={(e) => setName(e.target.value)}
                                        required
                                      />

                                      <label>Company</label>
                                      <input
                                        value={company}
                                        onChange={(e) => setCompany(e.target.value)}
                                        required
                                      />

                                      <label>Email</label>
                                      <input
                                        type="email"
                                        value={email}
                                        onChange={(e) => setEmail(e.target.value)}
                                        required
                                      />

                                      <button type="submit" className="modal-submit">
                                        Обновить
                                      </button>

                                      <button
                                        type="button"
                                        onClick={() => setIsEditOpen(false)}
                                      >
                                        Отмена
                                      </button>
                                    </form>

                                  </div>
                                </div>
                              )}
                            </td>

                          </tr>

                        ))}

                      </tbody>

                    </table>

                  </div>

                )}

              </div>


            </div>}

          </section>
        ) : null}
        </div>

      </main>


      {/* ADD CLIENT MODAL */}
      {isOpen && (

        <div
          className="modal-overlay"
          onClick={() => setIsOpen(false)}
        >

          <div
            className="client-modal"
            onClick={(e) => e.stopPropagation()}
          >

            <div className="modal-header">

              <div>
                <h2>Add new client</h2>
                <p>Enter the details of your new client.</p>
              </div>

              <button
                className="close-button"
                onClick={() => setIsOpen(false)}
              >
                ×
              </button>

            </div>


            <form onSubmit={addClient}>

              <label>Client name</label>

              <input
                type="text"
                placeholder="John Smith"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />


              <label>Company</label>

              <input
                type="text"
                placeholder="Company name"
                value={company}
                onChange={(e) => setCompany(e.target.value)}
                required
              />


              <label>Email address</label>

              <input
                type="email"
                placeholder="john@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />


              <button className="modal-submit" type="submit">
                Add client
              </button>

            </form>

          </div>

        </div>

      )}

    </div>
  );
}

export default App;
