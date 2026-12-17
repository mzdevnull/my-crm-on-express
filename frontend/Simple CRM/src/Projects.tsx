import { API_URL } from './api';
import { useEffect, useState, useRef } from "react";
import "./Projects.css";

const labels: Record<string, string> = {
  "Planning": "Планирование",
  "In progress": "В работе",
  "Review": "На проверке",
  "Completed": "Завершено",
};

interface Project {
  id: number;
  title: string;
  description: string;
  status: "In progress" | "Planning" | "Review" | "Completed";
  due: string;
  progress: number;
  client?: Client | null;
}
const statusClass: Record<Project["status"], string> = {
  "In progress": "in-progress",
  Planning: "planning",
  Review: "review",
  Completed: "completed",
};
interface Client {
  id: string | number;
  name: string;
}
function Projects({ username }: { username: string }) {
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [editingProjectId, setEditingProjectId] = useState<number | null>(null);
  const [selectedProject, setSelectedProject] = useState<Project | null>(null);
  const [loadState, setLoadState] = useState<"loading" | "ready" | "error">(() =>
    localStorage.getItem("token") ? "loading" : "error"
  );
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [projects, setProjects] = useState<Project[]>([]);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [status, setStatus] = useState<Project["status"]>("Planning");
  const [due, setDue] = useState("");
  const [progress, setProgress] = useState(0);
  const [statusFilter, setStatusFilter] = useState("All statuses");
  const [clientsList, setClientsList] = useState<Client[]>([]);
  const [selectedClientId, setSelectedClientId] = useState<string>('');
  const [notice, setNotice] = useState<{ content: string } | null>(null);
  const socketRef = useRef<WebSocket | null>(null);
  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token) return;

    const socket = new WebSocket('ws://188.242.124.186:8082?token=' + encodeURIComponent(token));
    socketRef.current = socket;

    socket.onmessage = (event) => {
      const message = JSON.parse(event.data);
      if (message.type === "notification" || message.type === "notificationToDelete"|| message.type === 'notificationToPatch') {
        const action = message.type === "notificationToPatch" ? "изменён"
          : message.type === "notificationToDelete" ? "удалён" : "создан";
        setNotice({ content: `Проект ${action}.${message.username ? ` Автор — ${message.username}` : ""}` });
        getProjects()
      }
    };

    return () => socket.close();
  }, []);
  function sendProjectNotification(type: 'notification' | 'notificationToDelete' |'notificationToPatch', username: string) {
    socketRef.current?.send(JSON.stringify({ type, username }))
  }
  async function getProjects() {
    const token = localStorage.getItem('token');
    if (!token) return;

    try {
      const response = await fetch(`${API_URL}/projects`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Не удалось загрузить проекты");
      }

      setProjects(data);
      setLoadState("ready");
    } catch (error) {
      setLoadState("error");
      console.error("Ошибка загрузки проектов:", error);
    }
  }


  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(null), 5000);
    return () => window.clearTimeout(timer);
  }, [notice]);

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token) return;
    let active = true;

    fetch(`${API_URL}/projects`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    })
      .then(async (response) => {
        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.error || "Не удалось загрузить проекты");
        }

        if (!Array.isArray(data)) throw new Error("Ожидался список проектов");
        if (!active) return;
        setProjects(data);
        setLoadState("ready");
      })
      .catch((error) => {
        if (!active) return;
        setLoadState("error");
        console.error("Ошибка загрузки проектов:", error);
      });
    return () => { active = false; };
  }, [loadAttempt]);

  function reloadProjects() {
    if (!localStorage.getItem("token")) return;
    setLoadState("loading");
    setLoadAttempt(current => current + 1);
  }

  async function addProject(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const token = localStorage.getItem("token");

    try {
      const response = await fetch(`${API_URL}/projects`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          title,
          description,
          status,
          due,
          progress,
          selectedClientId
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        console.error("Ошибка создания проекта:", data);
        return;
      }

      setProjects((currentProjects) => [
        ...currentProjects,
        { ...data.savedProject, progress: data.savedProject.progress ?? progress },
      ]);

      setTitle("");
      setDescription("");
      setStatus("Planning");
      setDue("");
      setProgress(0);
      setIsAddOpen(false);
      if (loadState === "error") reloadProjects();
      sendProjectNotification('notification', username);
    } catch (error) {
      console.error("Ошибка запроса:", error);
    }
  }

  async function deleteProject(projectId: number) {
    const token = localStorage.getItem("token");
    try {
      const response = await fetch(`${API_URL}/projects/${projectId}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await response.json();
      if (!response.ok) {
        console.error("Ошибка удаления проекта:", data);
        return;
      }
      setProjects((currentProjects) =>
        currentProjects.filter((project) => project.id !== projectId),
      );
      if (selectedProject?.id === projectId) setSelectedProject(null);
      sendProjectNotification('notificationToDelete', username);
    } catch (error) {
      console.error("Ошибка запроса при удалении проекта:", error);
    }
  }

  async function getClients() {
    const token = localStorage.getItem("token");
    try {
      const response = await fetch(`${API_URL}/clients`, {
        method: "GET",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json();

      if (!response.ok) {
        console.error("Ошибка загрузки клиентов:", data);
        return;
      }
      setClientsList(data);
    } catch (error) {
      console.error("Ошибка запроса при загрузке клиентов:", error);
    }
  }


  useEffect(() => {
    getClients();
  }, []);


  function changeProjectData(projectId: number) {
    const project = projects.find((item) => item.id === projectId);
    if (!project) return;
    setEditingProjectId(projectId);
    setTitle(project.title);
    setDescription(project.description);
    setStatus(project.status);
    setDue(project.due || "");
    setProgress(project.progress ?? 0);
    setSelectedProject(null);
    setIsEditOpen(true);
  }
  const filteredProjects = projects.filter((project) => {
    if (statusFilter === "All statuses") {
      return true;
    }

    return project.status === statusFilter;
  });

  async function updateProject(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (editingProjectId === null) return;

    const token = localStorage.getItem("token");
    try {
      const response = await fetch(`${API_URL}/projects/${editingProjectId}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ title, description, status, due, progress }),
      });
      const data = await response.json();
      if (!response.ok) {
        console.error("Ошибка обновления проекта:", data);
        return;
      }
      setProjects((current) =>
        current.map((project) => project.id === editingProjectId
          ? { ...project, ...data, progress: data.progress ?? progress }
          : project),
      );
      setIsEditOpen(false);
      setEditingProjectId(null);
      sendProjectNotification('notificationToPatch', username);
    } catch (error) {
      console.error("Ошибка запроса при обновлении проекта:", error);
    }
  }

  const inProgressCount = projects.filter(
    (project) => project.status === "In progress",
  ).length;

  const completedCount = projects.filter(
    (project) => project.status === "Completed",
  ).length;

  return (
    <section className="projects-page">
      <div role="status">
        {notice && <div className="project-toast"><span aria-hidden="true">✓</span>{notice.content}</div>}
      </div>
      <div className="projects-welcome">
        <div>
          <h1>Проекты</h1>
        </div>

        <button
          className="add-client-button"
          type="button"
          disabled={loadState === "loading"}
          onClick={() => setIsAddOpen(true)}
        >
          <span>+</span>Новый проект
        </button>
      </div>

      {loadState === "loading" && <p role="status">Загрузка проектов…</p>}
      {loadState === "error" && (
        <div>
          <p role="alert">Не удалось загрузить проекты.</p>
          <button type="button" className="settings-secondary-button" onClick={reloadProjects}>Попробовать снова</button>
        </div>
      )}
      {loadState === "ready" && projects.length === 0 && <p>Проектов пока нет. Создайте первый проект кнопкой выше.</p>}
      {loadState === "ready" && projects.length > 0 && (<>
        <div className="projects-stats">
          <div className="project-stat-card">
            <span>Всего проектов</span>
            <strong>{projects.length}</strong>
          </div>

          <div className="project-stat-card">
            <span>В работе</span>
            <strong className="primary-stat">{inProgressCount}</strong>
          </div>

          <div className="project-stat-card">
            <span>Завершено</span>
            <strong className="success-stat">{completedCount}</strong>
          </div>
        </div>

        <div className="projects-section-heading">
          <div>
            <h2>Все проекты</h2>
          </div>

          <label htmlFor="project-status-filter">Фильтр по статусу</label>
          <select
            id="project-status-filter"
            className="projects-filter"
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
          >
            <option value="All statuses">Все статусы</option>
            <option value="Planning">Планирование</option>
            <option value="In progress">В работе</option>
            <option value="Review">На проверке</option>
            <option value="Completed">Завершено</option>
          </select>
        </div>

        <div className="projects-grid">
          {filteredProjects.map((project) => (
            <article className="project-card" key={project.id}>
              <div className="project-card-header">
                <h3>{project.title}</h3>
                <button
                  className="project-more"
                  type="button"
                  aria-label={`Удалить ${project.title}`}
                  title="Удалить проект"
                  onClick={() => deleteProject(project.id)}
                >
                  🗑
                </button>
              </div>

              <p className="project-description">{project.description}</p>

              <div className="project-meta">
                <span className={`project-tag ${statusClass[project.status]}`}>
                  <span className="project-tag-dot" aria-hidden="true" />
                  {labels[project.status] ?? project.status}
                </span>
                <span className="project-due">{project.due || "Без срока"}</span>
              </div>

              {project.client?.name && (
                <div className="project-client-chip" title={`Клиент: ${project.client.name}`}>
                  <span className="project-client-avatar" aria-hidden="true">{project.client.name.charAt(0).toUpperCase()}</span>
                  <span className="project-client-copy"><small>Клиент</small><strong>{project.client.name}</strong></span>
                </div>
              )}

              <div className="project-progress">
                <div className="project-progress-label">
                  <span>Прогресс</span>
                  <strong>{project.progress ?? 0}%</strong>
                </div>
                <div className="project-progress-track">
                  <span
                    style={{
                      width: `${project.progress ?? 0}%`,
                    }}
                  />
                </div>
              </div>

              <div className="project-card-footer">
                <span />
                <button
                  className="project-view"
                  type="button"
                  onClick={() => setSelectedProject(project)}
                >
                  Открыть проект →
                </button>
              </div>
            </article>
          ))}
        </div>

        {filteredProjects.length === 0 && <p>Нет проектов с таким статусом.</p>}
      </>)}

      {isAddOpen && (
        <div
          className="modal-overlay"
          onClick={() => setIsAddOpen(false)}
        >
          <div
            className="client-modal project-modal"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="modal-header">
              <div>
                <h2>Новый проект</h2>
              </div>

              <button
                className="close-button"
                type="button"
                onClick={() => setIsAddOpen(false)}
              >
                ×
              </button>
            </div>

            <form onSubmit={addProject}>
              <label htmlFor="project-title">Название проекта</label>
              <input
                id="project-title"
                placeholder="Website redesign"
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                required
              />

              <label htmlFor="project-description">Описание</label>
              <textarea
                id="project-description"
                placeholder="Опишите проект"
                rows={3}
                value={description}
                onChange={(event) => setDescription(event.target.value)}
              />

              <div className="project-form-row">
                <div>
                  <label htmlFor="project-status">Статус</label>
                  <select
                    id="project-status"
                    value={status}
                    onChange={(event) =>
                      setStatus(event.target.value as Project["status"])
                    }
                  >
                    <option value="Planning">Планирование</option>
                    <option value="In progress">В работе</option>
                    <option value="Review">На проверке</option>
                    <option value="Completed">Завершено</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="project-due-date">Срок</label>
                  <input
                    id="project-due-date"
                    type="date"
                    value={due}
                    onChange={(event) => setDue(event.target.value)}
                  />
                </div>
              </div>

              <div className="project-client-picker">
                <label htmlFor="project-clients">Клиент</label>
                <div className="project-client-select-wrap">
                  <span className="project-client-select-icon" aria-hidden="true">♧</span>
                  <select
                    id="project-clients"
                    value={selectedClientId}
                    onChange={(event) => setSelectedClientId(event.target.value)}
                  >
                    <option value="">Выберите клиента</option>
                    {clientsList.map((client) => (
                      <option key={client.id} value={client.id}>
                        {client.name}
                      </option>
                    ))}
                  </select>
                </div>
                {selectedClientId && (
                  <div className="project-client-selected">
                    <span className="project-client-avatar" aria-hidden="true">
                      {clientsList.find((item) => String(item.id) === selectedClientId)?.name.charAt(0).toUpperCase()}
                    </span>
                    <span><small>Клиент проекта</small><strong>{clientsList.find((item) => String(item.id) === selectedClientId)?.name}</strong></span>
                    <span className="project-client-check" aria-hidden="true">✓</span>
                  </div>
                )}
              </div>



              <div className="project-progress-input">
                <div className="project-progress-input-heading">
                  <label htmlFor="project-progress">Выполнение проекта</label>
                  <strong>{progress}%</strong>
                </div>
                <input id="project-progress" type="range" min="0" max="100" step="1" value={progress} style={{ background: `linear-gradient(to right, #7028F5 0%, #7028F5 ${progress}%, #e8e1f2 ${progress}%, #e8e1f2 100%)` }} onChange={(event) => setProgress(Number(event.target.value))} />
                <div className="progress-range-labels"><span>0%</span><span>100%</span></div>
              </div>

              <button className="modal-submit" type="submit">
                Создать проект
              </button>
            </form>
          </div>
        </div>
      )}

      {selectedProject && (
        <div
          className="modal-overlay"
          onClick={() => setSelectedProject(null)}
        >
          <div
            className="client-modal project-modal project-details-modal"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="details-topline">
              <div>
                <p className="details-project-id">#{selectedProject.id}</p>
              </div>
              <button className="close-button" type="button" onClick={() => setSelectedProject(null)}>×</button>
            </div>
            <div className="details-title-row">
              <div>
                <h2>{selectedProject.title}</h2>
              </div>
              <span className={`project-tag ${statusClass[selectedProject.status]}`}>
                <span className="project-tag-dot" />{labels[selectedProject.status] ?? selectedProject.status}
              </span>
            </div>
            <div className="details-content">
              <section className="details-progress-card">
                <div className="details-progress-heading">
                  <div><span>Выполнение проекта</span><strong>{selectedProject.progress ?? 0}%</strong></div>
                  <span className="details-progress-caption">Выполнено</span>
                </div>
                <div className="details-progress-track"><span style={{ width: `${selectedProject.progress ?? 0}%` }} /></div>
              </section>
              {(selectedProject.description || selectedProject.client?.name || selectedProject.due) && (
                <section className="details-section">
                  <h3>О проекте</h3>
                  {selectedProject.description && <p className="details-description">{selectedProject.description}</p>}
                  <div className="details-info-grid">
                    {selectedProject.client?.name && <div><span>Клиент</span><strong>{selectedProject.client.name}</strong></div>}
                    {selectedProject.due && <div><span>Срок</span><strong>{selectedProject.due}</strong></div>}
                  </div>
                </section>
              )}
            </div>
            <div className="details-actions">
              <button className="details-secondary-button" type="button" onClick={() => setSelectedProject(null)}>Закрыть</button>
              <button className="details-primary-button" type="button" onClick={() => changeProjectData(selectedProject.id)}>Редактировать проект</button>
            </div>
          </div>
        </div>
      )}

      {isEditOpen && (
        <div className="modal-overlay" onClick={() => setIsEditOpen(false)}>
          <div className="client-modal project-modal project-edit-modal" onClick={(event) => event.stopPropagation()}>
            <div className="edit-modal-heading">
              <div className="edit-modal-icon" aria-hidden="true">✎</div>
              <div className="edit-modal-title">
                <h2>Редактировать проект</h2>
              </div>
              <button className="close-button" type="button" onClick={() => setIsEditOpen(false)}>×</button>
            </div>
            <form onSubmit={updateProject}>
              <div className="edit-form-section">
                <div className="edit-section-heading">
                  <span className="edit-section-number">01</span>
                  <div><strong>О проекте</strong><small>Название и описание</small></div>
                </div>
                <label htmlFor="edit-project-title">Название проекта</label>
                <input id="edit-project-title" value={title} onChange={(event) => setTitle(event.target.value)} required />
                <label htmlFor="edit-project-description">Описание</label>
                <textarea id="edit-project-description" rows={3} value={description} onChange={(event) => setDescription(event.target.value)} />
              </div>
              <div className="edit-form-section edit-form-meta">
                <div className="edit-section-heading">
                  <span className="edit-section-number">02</span>
                  <div><strong>Срок и статус</strong></div>
                </div>
                <div className="project-form-row">
                  <div>
                    <label htmlFor="edit-project-status">Статус</label>
                    <select id="edit-project-status" value={status} onChange={(event) => setStatus(event.target.value as Project["status"])}>
                      <option value="Planning">Планирование</option>
                      <option value="In progress">В работе</option>
                      <option value="Review">На проверке</option>
                      <option value="Completed">Завершено</option>
                    </select>
                  </div>
                  <div>
                    <label htmlFor="edit-project-due">Срок</label>
                    <input id="edit-project-due" type="date" value={due} onChange={(event) => setDue(event.target.value)} />
                  </div>
                </div>
                <div className="project-progress-input">
                  <div className="project-progress-input-heading">
                    <label htmlFor="edit-project-progress">Выполнение проекта</label>
                    <strong>{progress}%</strong>
                  </div>
                  <input id="edit-project-progress" type="range" min="0" max="100" step="1" value={progress} style={{ background: `linear-gradient(to right, #7028F5 0%, #7028F5 ${progress}%, #e8e1f2 ${progress}%, #e8e1f2 100%)` }} onChange={(event) => setProgress(Number(event.target.value))} />
                  <div className="progress-range-labels"><span>0%</span><span>100%</span></div>
                </div>
              </div>
              <div className="edit-modal-footer">
                <button className="modal-submit" type="submit">Сохранить изменения <span aria-hidden="true">→</span></button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}

export default Projects;
