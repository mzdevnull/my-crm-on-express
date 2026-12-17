import { BlackHole } from "./Cosmos";
import OrbitStats, { ArrivalClock } from "./OrbitStats";
import { API_URL } from './api';
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import "./App.css";
import Login from "./login";
import Register from "./register";
import Activity, { type ActivityRecord } from "./Activity";
import Projects from "./Projects";
import Tasks from "./Tasks";
import Settings from "./Settings";
import Finance from "./Finance";
import ThemeToggle, { type Theme } from "./ThemeToggle";
import "./theme.css";
import "./Dashboard.css";
import DashboardIcon from "./DashboardIcon";

const pageNames = {
  dashboard: "Обзор", activity: "Уведомления", clients: "Клиенты", projects: "Проекты",
  tasks: "Задачи", finance: "Финансы", settings: "Настройки",
} as const;
type Page = keyof typeof pageNames;
const pages = Object.keys(pageNames) as Page[];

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

function getAction(type: string) {
  if (type === "notification") return "Проект создан";
  if (type === "notificationToPatch") return "Проект изменён";
  if (type === "notificationToDelete") return "Проект удалён";
  if (type === "taskNotification") return "Задача создана";
  if (type === "taskNotificationToPatch") return "Задача изменена";
  if (type === "taskNotificationToDelete") return "Задача удалена";
  if (type === "AddedClient") return "Клиент добавлен";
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
  const [metricStates, setMetricStates] = useState<Partial<Record<Page, "ready" | "error">>>({});
  const [clients, setClients] = useState<Client[]>([]);
  const [projects, setProjects] = useState<ProjectSummary[]>([]);
  const [taskSummary] = useState<TaskSummary>({ total: 0, active: 0, waiting: 0, completed: 0 });
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [showRegister, setShowRegister] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [currentPage, setCurrentPage] = useState<Page>("dashboard");
  const [activityStatus, setActivityStatus] = useState("loading");
  const [events, setEvents] = useState<ActivityRecord[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const [name, setName] = useState("");
  const [company, setCompany] = useState("");
  const [email, setEmail] = useState("");
  const [editingClientId, setEditingClientId] = useState<number | null>(null);
  const [isEditOpen, setIsEditOpen] = useState(false);

  const sendEvent = useRef<((payload: string) => void) | null>(null);
  const [projectRevision, setProjectRevision] = useState(0);
  const [taskRevision, setTaskRevision] = useState(0);
  const [notice, setNotice] = useState<{ content: string } | null>(null);

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(null), 5000);
    return () => window.clearTimeout(timer);
  }, [notice]);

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

  useLayoutEffect(() => {
    window.scrollTo(0, 0);
  }, [currentPage]);
  async function loadClients() {
    const token = localStorage.getItem("token");

    try {
      const response = await fetch(`${API_URL}/clients`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (!response.ok) throw new Error(`HTTP ${response.status}`);

      const rows: Client[] = await response.json();

      setClients(rows);
      setMetricStates(current => ({ ...current, clients: "ready" }));
    } catch {
      setMetricStates(current => ({ ...current, clients: "error" }));
    }
  }
  useEffect(() => {
    if (!isLoggedIn) return;

    const token = localStorage.getItem("token");
    if (!token) return;

    loadClients();
    let active = true;
    async function getActivity() {
      const token = localStorage.getItem("token");
      try {
        const response = await fetch(`${API_URL}/activity`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const data = await response.json();
        if (!active) return;
        setEvents(current => [...current, ...data]);
        setActivityStatus("ready");
      } catch (error) {
        if (!active) return;
        console.error("Ошибка загрузки истории:", error);
        setActivityStatus("error");
      }
    }

    void getActivity();

    const url = new URL(API_URL + "/", window.location.origin);
    url.protocol = url.protocol === "https:" ? "wss:" : "ws:";
    url.searchParams.set("token", token);

    let socket: WebSocket;
    let retry: number | undefined;
    let delay = 1000;
    const pending: string[] = [];

    function connect() {
      socket = new WebSocket(url);
      socket.onopen = () => {
        delay = 1000;
        for (const payload of pending) socket.send(payload);
        pending.length = 0;
      };
      socket.onmessage = (event) => {
        const { type, username } = JSON.parse(event.data);
        const action = getAction(type);
        if (!action) return;

        setEvents(current => [{ username, action }, ...current]);
        setNotice({ content: action + (username ? ". Автор — " + username : "") });

        if (type === "AddedClient") loadClients();
        else if (type.startsWith("taskNotification")) setTaskRevision(n => n + 1);
        else setProjectRevision(n => n + 1);
      };
      socket.onclose = (event) => {
        if (!active || event.code === 1008) return;
        retry = window.setTimeout(connect, delay);
        delay = Math.min(delay * 2, 15000);
      };
    }

    connect();
    sendEvent.current = (payload) => {
      if (socket.readyState === WebSocket.OPEN) socket.send(payload);
      else pending.push(payload);
    };

    return () => {
      active = false;
      window.clearTimeout(retry);
      sendEvent.current = null;
      socket.onopen = null;
      socket.onmessage = null;
      socket.close();
      setNotice(null);
    };
  }, [isLoggedIn]);

  function toggleTheme() {
    setTheme((current) => current === "dark" ? "light" : "dark");
  }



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

  const { username } = user;

  function sendNotification(type: string) {
    sendEvent.current?.(JSON.stringify({ type, username }));
  }

  async function addClient(e: React.FormEvent) {
    e.preventDefault();
    const token = localStorage.getItem('token')
    if (!token) return;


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

      const savedClient: Client = data.savedClient;
      setClients(current => current.some(client => client.id === savedClient.id)
        ? current : [...current, savedClient]);

      setName("");
      setCompany("");
      setEmail("");
      setIsOpen(false);
      sendNotification("AddedClient");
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

  const metrics = [
    { page: "clients", label: "Клиенты", value: clients.length, detail: clients.length ? `Последний: ${clients[clients.length - 1].name}` : "Пока нет клиентов" },
    { page: "projects", label: "Проекты", value: projects.length, detail: `В работе: ${projects.filter(project => project.status === "In progress").length}` },
    { page: "tasks", label: "Задачи", value: taskSummary.total, detail: `В работе: ${taskSummary.active} · Готово: ${taskSummary.completed}` },
  ] as const;

  return (
    <div className="dashboard" data-section={currentPage}>
      <ArrivalClock events={events} />

      {/* SIDEBAR */}
      <aside className="dashboard-sidebar">

        <div className="dashboard-logo">
          <span className="logo-icon" aria-hidden="true" />
          <span>Northstar CRM</span>
        </div>

        <div className="workspace-selector">
          <div className="workspace-icon">N</div>
          <div>
            <strong>Пространство Nexus</strong>
            <small>Личное пространство</small>
          </div>

        </div>

        <nav className="sidebar-nav" aria-label="Рабочее пространство">
          {pages.map(page => (
            <button type="button" key={page} className={`sidebar-link ${page === currentPage ? "active" : ""}`}
              aria-current={page === currentPage ? "page" : undefined} onClick={() => setCurrentPage(page)}>
              <DashboardIcon name={page} />{pageNames[page]}
            </button>
          ))}
        </nav>

        <div className="sidebar-profile">
          <div className="profile-avatar">{user?.username.charAt(0).toUpperCase()}</div>

          <div className="profile-info">
            <strong>{user?.username}</strong>
            <small>Администратор</small>
          </div>


        </div>

      </aside>


      {/* MAIN CONTENT */}
      <main className="dashboard-main">

        {/* HEADER */}
        <div role="status">
          {notice && <div className="project-toast"><span aria-hidden="true">✓</span>{notice.content}</div>}
        </div>
        <header className="dashboard-header">

          <select className="mobile-page-select" aria-label="Раздел" value={currentPage}
            onChange={event => setCurrentPage(event.target.value as Page)}>
            {pages.map(page => <option key={page} value={page}>{pageNames[page]}</option>)}
          </select>
          <div className="breadcrumb">
            Рабочее пространство <span>/</span> {pageNames[currentPage]}
          </div>

          <div className="header-actions">
            <ThemeToggle theme={theme} onToggle={toggleTheme} />
            <button className="notification-button" onClick={() => setCurrentPage("activity")} aria-label="Уведомления"><DashboardIcon name="bell" /></button>

            <div className="header-user">
              <div className="header-avatar">{user?.username.charAt(0).toUpperCase()}</div>
              <span>{user?.username}</span>
            </div>

            <button
              className="logout-button"
              onClick={() => {
                setIsLoggedIn(false);
                setUser(null);
                setEvents([]);
                setActivityStatus("loading");
                setMetricStates({});
                setClients([]);
                setProjects([]);
                localStorage.removeItem("token");
                localStorage.removeItem("email");
                localStorage.removeItem("username");
              }}
            >
              Выйти
            </button>
          </div>

        </header>


        {/* CONTENT */}
        <div key={currentPage} className="page-transition">
          {currentPage === "activity" ? (
            <Activity events={events} status={activityStatus} />
          ) : currentPage === "projects" ? (
            <Projects revision={projectRevision} sendProjectNotification={sendNotification} />
          ) : currentPage === "tasks" ? (
            <Tasks revision={taskRevision} sendTaskNotification={sendNotification} />
          ) : currentPage === "finance" ? (
            <Finance />
          ) : currentPage === "settings" ? (
            <Settings theme={theme} onThemeChange={setTheme} />
          ) : currentPage === "clients" || currentPage === "dashboard" ? (
            <section className="dashboard-content">

              {currentPage === "dashboard" ? (
                <>
                  <div className="workspace-hero">
                    <div className="hero-copy">
                      <div className="hero-date">{new Date().toLocaleDateString("ru-RU", {weekday:"long", day:"numeric", month:"long"})}</div>
                      <h1>Здравствуйте,<br /><span>{user.username}</span></h1>
                      <div className="hero-actions">
                        <button type="button" onClick={() => setIsOpen(true)}><DashboardIcon name="plus" />Добавить клиента</button>
                        <button type="button" onClick={() => setCurrentPage("activity")}><DashboardIcon name="activity" />История действий</button>
                      </div>
                    </div>
                    <div className="hero-orbit"><BlackHole /></div>
                  </div>
                  <div className="workspace-metrics">
                    {metrics.map(({ page, label, value, detail }) => (
                      <button className="workspace-metric" key={page} onClick={() => setCurrentPage(page)}>
                        <span className="metric-name"><DashboardIcon name={page} />{label}</span>
                        <DashboardIcon name="arrow" />
                        <strong>{metricStates[page] === "ready" ? value : "—"}</strong>
                        <small>{metricStates[page] === "ready" ? detail : metricStates[page] === "error" ? "Не удалось загрузить" : "Загрузка…"}</small>
                      </button>
                    ))}
                  </div>
                  <OrbitStats events={events} />
                  <div className="workspace-shortcuts">
                    <button onClick={() => setCurrentPage("settings")}><DashboardIcon name="settings" />Настройки<DashboardIcon name="arrow" /></button>
                    <button onClick={() => setCurrentPage("finance")}><DashboardIcon name="finance" />Финансы<DashboardIcon name="arrow" /></button>
                  </div>
                </>
              ) : (
                <header className="list-heading">
                  <h1>Клиенты</h1>
                  <button className="add-client-button" onClick={() => setIsOpen(true)}><span>+</span>Добавить клиента</button>
                </header>
              )}

              {/* MAIN GRID */}
              {currentPage === "clients" && <div className="dashboard-grid clients-only-grid">

                {/* CLIENTS */}
                <div className="dashboard-panel clients-panel list-panel">

                  {clients.length === 0 ? (

                    <div className="clients-empty">

                      <div className="empty-icon">♧</div>

                      <h3>Клиентов пока нет</h3>



                    </div>

                  ) : (

                    <div className="clients-table-wrapper">

                      <table className="clients-table">

                        <thead>
                          <tr>
                            <th>Клиент</th>
                            <th>Компания</th>
                            <th>Почта</th>
                            <th>Действия</th>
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
                                <div className="row-actions">
                                  <button onClick={() => changeClientData(client.id)}>Изменить</button>
                                  <button className="danger-action" onClick={() => deleteClient(client.id)}>Удалить</button>
                                </div>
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


      {isEditOpen && (
        <div className="modal-overlay">
          <div className="client-modal">

            <div className="modal-header">
              <h2>Редактировать клиента</h2>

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
              <label>Имя</label>
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />

              <label>Компания</label>
              <input
                value={company}
                onChange={(e) => setCompany(e.target.value)}
                required
              />

              <label>Почта</label>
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
                <h2>Новый клиент</h2>
              </div>

              <button
                className="close-button"
                onClick={() => setIsOpen(false)}
              >
                ×
              </button>

            </div>


            <form onSubmit={addClient}>

              <label>Имя клиента</label>

              <input
                type="text"
                placeholder="John Smith"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />


              <label>Компания</label>

              <input
                type="text"
                placeholder="Название компании"
                value={company}
                onChange={(e) => setCompany(e.target.value)}
                required
              />


              <label>Электронная почта</label>

              <input
                type="email"
                placeholder="john@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />


              <button className="modal-submit" type="submit">
                Добавить клиента
              </button>

            </form>

          </div>

        </div>

      )}

    </div>
  );
}

export default App;
