import { API_URL } from './api';
import { useEffect, useRef, useState } from "react";
import "./Tasks.css";

const labels: Record<string, string> = {
  "To do": "К выполнению",
  "In progress": "В работе",
  "Completed": "Завершено",
};

interface Task {
  id: number;
  title: string;
  description: string | null;
  status: "In progress" | "To do" | "Completed";
  due: string;
  client?: Client | null;
}

interface Client {
  id: number;
  name: string;
}

type TaskNotification = "taskNotification" | "taskNotificationToDelete" | "taskNotificationToPatch";

function Tasks({ username }: { username: string }) {
  const socketRef = useRef<WebSocket | null>(null);
  const [notice, setNotice] = useState<{ content: string } | null>(null);
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [editingTaskId, setEditingTaskId] = useState<number | null>(null);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [clientsList, setClientsList] = useState<Client[]>([]);
  const [selectedClientId, setSelectedClientId] = useState("");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [status, setStatus] = useState<Task["status"]>("To do");
  const [due, setDue] = useState("");
  const [statusFilter, setStatusFilter] = useState("All tasks");

  useEffect(() => {
    const token = localStorage.getItem("token");

    fetch(`${API_URL}/clients`, { headers: { Authorization: `Bearer ${token}` } })
      .then((response) => response.json())
      .then((data) => setClientsList(data))
      .catch((error) => console.error("Ошибка загрузки клиентов:", error));

    if (!token) return;
    const socket = new WebSocket("ws://188.242.124.186:8082?token=" + encodeURIComponent(token));
    socketRef.current = socket;
    socket.onmessage = (event) => {
      const { type, username } = JSON.parse(event.data);
      if (type !== "taskNotification" && type !== "taskNotificationToDelete" && type !== "taskNotificationToPatch") return;

      const action = type === "taskNotificationToPatch" ? "изменена"
        : type === "taskNotificationToDelete" ? "удалена" : "создана";
      setNotice({ content: `Задача ${action}.${username ? ` Автор — ${username}` : ""}` });
      getTasks();
    };
    getTasks();

    return () => {
      socketRef.current = null;
      socket.close();
    };

    function getTasks() {
      fetch(`${API_URL}/tasks`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      })
        .then(async (response) => {
          const data = await response.json();

          if (!response.ok) {
            throw new Error(data.error || "Не удалось загрузить задачи");
          }

          setTasks(data);
        })
        .catch((error) => {
          console.error("Ошибка загрузки задач:", error);
        });
    }
  }, []);

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(null), 5000);
    return () => window.clearTimeout(timer);
  }, [notice]);

  function sendTaskNotification(type: TaskNotification) {
    if (socketRef.current?.readyState === WebSocket.OPEN) {
      socketRef.current.send(JSON.stringify({ type, username }));
    }
  }

  async function addTask(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const token = localStorage.getItem("token");

    try {
      const response = await fetch(`${API_URL}/tasks`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ title, description, status, due, clientId: selectedClientId || null }),
      });

      const data = await response.json();

      if (!response.ok) {
        console.error("Ошибка создания задачи:", data);
        return;
      }

      setTasks((currentTasks) => [data, ...currentTasks]);
      setTitle("");
      setDescription("");
      setStatus("To do");
      setDue("");
      setSelectedClientId("");
      setIsAddOpen(false);
      sendTaskNotification("taskNotification");
    } catch (error) {
      console.error("Ошибка запроса:", error);
    }
  }

  async function deleteTask(taskId: number) {
    const token = localStorage.getItem("token");

    try {
      const response = await fetch(`${API_URL}/tasks/${taskId}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });

      const data = await response.json();

      if (!response.ok) {
        console.error("Ошибка удаления задачи:", data);
        return;
      }

      setTasks((currentTasks) =>
        currentTasks.filter((task) => task.id !== taskId),
      );
      sendTaskNotification("taskNotificationToDelete");
    } catch (error) {
      console.error("Ошибка запроса при удалении задачи:", error);
    }
  }

  async function toggleTaskCompletion(task: Task) {
    const status: Task["status"] = task.status === "Completed" ? "To do" : "Completed";
    const token = localStorage.getItem("token");

    try {
      const response = await fetch(`${API_URL}/tasks/${task.id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ status }),
      });
      const data = await response.json();

      if (!response.ok) {
        console.error("Ошибка обновления задачи:", data);
        return;
      }

      setTasks((currentTasks) => currentTasks.map((item) => item.id === task.id ? data : item));
      sendTaskNotification("taskNotificationToPatch");
    } catch (error) {
      console.error("Ошибка запроса при обновлении задачи:", error);
    }
  }

  function changeTaskData(taskId: number) {
    const task = tasks.find((item) => item.id === taskId);
    if (!task) return;

    setEditingTaskId(taskId);
    setTitle(task.title);
    setDescription(task.description || "");
    setStatus(task.status);
    setDue(task.due || "");
    setIsEditOpen(true);
  }

  const filteredTasks = tasks.filter((task) => {
    if (statusFilter === "All tasks") {
      return true;
    }

    return task.status === statusFilter;
  });

  async function updateTask(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (editingTaskId === null) return;

    const token = localStorage.getItem("token");

    try {
      const response = await fetch(`${API_URL}/tasks/${editingTaskId}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ title, description, status, due }),
      });

      const data = await response.json();

      if (!response.ok) {
        console.error("Ошибка обновления задачи:", data);
        return;
      }

      setTasks((currentTasks) =>
        currentTasks.map((task) =>
          task.id === editingTaskId ? data : task,
        ),
      );
      setIsEditOpen(false);
      setEditingTaskId(null);
      sendTaskNotification("taskNotificationToPatch");
    } catch (error) {
      console.error("Ошибка запроса при обновлении задачи:", error);
    }
  }

  const inProgressCount = tasks.filter(
    (task) => task.status === "In progress",
  ).length;
  const completedCount = tasks.filter(
    (task) => task.status === "Completed",
  ).length;
  const toDoCount = tasks.filter(
    (task) => task.status === "To do",
  ).length;

  return (
    <section className="tasks-page">
      <div role="status">
        {notice && <div className="project-toast"><span aria-hidden="true">✓</span>{notice.content}</div>}
      </div>
      <header className="list-heading">
        <div>
          <h1>Задачи</h1>
        </div>

        <button
          className="tasks-add-button"
          type="button"
          onClick={() => setIsAddOpen(true)}
        >
          <span>＋</span> Новая задача
        </button>
      </header>

      <div className="tasks-summary">
        <article>
          <span className="tasks-summary-icon purple">↗</span>
          <div>
            <small>В работе</small>
            <strong>{inProgressCount}</strong>
          </div>
        </article>

        <article>
          <span className="tasks-summary-icon amber">◷</span>
          <div>
            <small>К выполнению</small>
            <strong>{toDoCount}</strong>
          </div>
        </article>

        <article>
          <span className="tasks-summary-icon green">✓</span>
          <div>
            <small>Завершено</small>
            <strong>{completedCount}</strong>
          </div>
        </article>
      </div>

      <div className="tasks-panel list-panel">
        <div className="tasks-panel-heading">
          <span>Всего задач: {tasks.length}</span>

          <select
            className="tasks-filter-button"
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
            aria-label="Фильтр задач по статусу"
          >
            <option value="All tasks">Все задачи</option>
            <option value="To do">К выполнению</option>
            <option value="In progress">В работе</option>
            <option value="Completed">Завершено</option>
          </select>
        </div>

        <div className="tasks-table-wrap">
          <table className="tasks-table">
            <thead>
              <tr>
                <th>Задача</th>
                <th>Статус</th>
                <th>Срок</th>
                <th>Действия</th>
              </tr>
            </thead>

            <tbody>
              {filteredTasks.map((task) => (
                <tr key={task.id}>
                  <td>
                    <div className="task-title-cell">
                      <button
                        type="button"
                        className={`task-check ${
                          task.status === "Completed" ? "checked" : ""
                        }`}
                        onClick={() => toggleTaskCompletion(task)}
                        aria-label={task.status === "Completed" ? "Вернуть задачу в работу" : "Завершить задачу"}
                        aria-pressed={task.status === "Completed"}
                      >
                        {task.status === "Completed" ? "✓" : ""}
                      </button>

                      <div>
                        <strong>{task.title}</strong>
                        {task.description && (
                          <small className="task-description-cell">
                            {task.description}
                          </small>
                        )}
                      </div>
                    </div>
                  </td>

                  <td>
                    <span
                      className={`task-status-tag ${task.status
                        .toLowerCase()
                        .replace(" ", "-")}`}
                    >
                      <i />
                      {labels[task.status] ?? task.status}
                    </span>
                  </td>

                  <td className="task-due-date">{task.due || "—"}</td>

                  <td>
                    <div className="row-actions">
                      <button
                        type="button"
                        onClick={() => changeTaskData(task.id)}
                      >
                        Изменить
                      </button>
                      <button
                        type="button"
                        className="danger-action"
                        onClick={() => deleteTask(task.id)}
                      >
                        Удалить
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {filteredTasks.length === 0 && (
            <div className="tasks-empty-state">
              <span className="tasks-empty-icon">✓</span>
              <strong>
                {statusFilter === "All tasks"
                  ? "Задач пока нет"
                  : "Нет задач с таким статусом"}
              </strong>
              <p>
                {statusFilter === "All tasks"
                  ? "Создайте первую задачу."
                  : "Выберите другой статус."}
              </p>
              {statusFilter === "All tasks" && (
                <button
                  type="button"
                  onClick={() => setIsAddOpen(true)}
                >
                  Создать первую задачу
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {isAddOpen && (
        <div
          className="tasks-modal-backdrop"
          onClick={() => setIsAddOpen(false)}
        >
          <section
            className="tasks-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="add-task-title"
            onClick={(event) => event.stopPropagation()}
          >
            <header className="tasks-modal-header">
              <div>
                <h2 id="add-task-title">Новая задача</h2>
              </div>

              <button
                type="button"
                className="tasks-modal-close"
                aria-label="Закрыть"
                onClick={() => setIsAddOpen(false)}
              >
                ×
              </button>
            </header>

            <form onSubmit={addTask}>
              <label htmlFor="new-task-title">Название задачи</label>
              <input
                id="new-task-title"
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                placeholder="Подготовить описание проекта"
                required
              />

              <label htmlFor="new-task-description">Описание</label>
              <textarea
                id="new-task-description"
                rows={3}
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                placeholder="Краткое описание"
              />

              <div className="tasks-client-picker">
                <label htmlFor="task-clients">Клиент</label>
                <div className="tasks-client-select-wrap">
                  <span aria-hidden="true">♧</span>
                  <select
                    id="task-clients"
                    value={selectedClientId}
                    onChange={(event) => setSelectedClientId(event.target.value)}
                  >
                    <option value="">Выберите клиента</option>
                    {clientsList.map((client) => (
                      <option key={client.id} value={client.id}>{client.name}</option>
                    ))}
                  </select>
                </div>
                {selectedClientId && (
                  <div className="tasks-client-selected">
                    <span className="tasks-client-avatar" aria-hidden="true">
                      {clientsList.find((item) => String(item.id) === selectedClientId)?.name.charAt(0).toUpperCase()}
                    </span>
                    <span><small>Клиент задачи</small><strong>{clientsList.find((item) => String(item.id) === selectedClientId)?.name}</strong></span>
                    <span className="tasks-client-check" aria-hidden="true">✓</span>
                  </div>
                )}
              </div>

              <div className="tasks-form-grid">
                <div>
                  <label htmlFor="new-task-status">Статус</label>
                  <select
                    id="new-task-status"
                    value={status}
                    onChange={(event) =>
                      setStatus(event.target.value as Task["status"])
                    }
                  >
                    <option value="To do">К выполнению</option>
                    <option value="In progress">В работе</option>
                    <option value="Completed">Завершено</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="new-task-due">Срок</label>
                  <input
                    id="new-task-due"
                    type="date"
                    value={due}
                    onChange={(event) => setDue(event.target.value)}
                  />
                </div>
              </div>

              <footer className="tasks-modal-actions">
                <button
                  type="button"
                  className="tasks-cancel-button"
                  onClick={() => setIsAddOpen(false)}
                >
                  Отмена
                </button>
                <button type="submit" className="tasks-save-button">
                  Создать задачу
                </button>
              </footer>
            </form>
          </section>
        </div>
      )}

      {isEditOpen && (
        <div
          className="tasks-modal-backdrop"
          onClick={() => setIsEditOpen(false)}
        >
          <section
            className="tasks-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="edit-task-title"
            onClick={(event) => event.stopPropagation()}
          >
            <header className="tasks-modal-header">
              <div>
                <h2 id="edit-task-title">Редактировать задачу</h2>
              </div>

              <button
                type="button"
                className="tasks-modal-close"
                aria-label="Закрыть"
                onClick={() => setIsEditOpen(false)}
              >
                ×
              </button>
            </header>

            <form onSubmit={updateTask}>
              <label htmlFor="edit-task-title-input">Название задачи</label>
              <input
                id="edit-task-title-input"
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                required
              />

              <label htmlFor="edit-task-description">Описание</label>
              <textarea
                id="edit-task-description"
                rows={3}
                value={description}
                onChange={(event) => setDescription(event.target.value)}
              />

              <div className="tasks-form-grid">
                <div>
                  <label htmlFor="edit-task-status">Статус</label>
                  <select
                    id="edit-task-status"
                    value={status}
                    onChange={(event) =>
                      setStatus(event.target.value as Task["status"])
                    }
                  >
                    <option value="To do">К выполнению</option>
                    <option value="In progress">В работе</option>
                    <option value="Completed">Завершено</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="edit-task-due">Срок</label>
                  <input
                    id="edit-task-due"
                    type="date"
                    value={due}
                    onChange={(event) => setDue(event.target.value)}
                  />
                </div>
              </div>

              <footer className="tasks-modal-actions">
                <button
                  type="button"
                  className="tasks-cancel-button"
                  onClick={() => setIsEditOpen(false)}
                >
                  Отмена
                </button>
                <button type="submit" className="tasks-save-button">
                  Сохранить изменения
                </button>
              </footer>
            </form>
          </section>
        </div>
      )}
    </section>
  );
}

export default Tasks;
