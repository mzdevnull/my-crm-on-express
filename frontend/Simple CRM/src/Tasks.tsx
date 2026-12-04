import { useEffect, useState } from "react";
import "./Tasks.css";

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

function Tasks() {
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
  const API_URL = "http://localhost:3000";

  useEffect(() => {
    const token = localStorage.getItem("token");

    fetch(`${API_URL}/clients`, { headers: { Authorization: `Bearer ${token}` } })
      .then((response) => response.json())
      .then((data) => setClientsList(data))
      .catch((error) => console.error("Ошибка загрузки клиентов:", error));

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
  }, []);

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
      <header className="tasks-heading">
        <div>
          <span className="tasks-eyebrow">WORKSPACE</span>
          <h1>Tasks</h1>
          <p>Create tasks and keep track of their progress.</p>
        </div>

        <button
          className="tasks-add-button"
          type="button"
          onClick={() => setIsAddOpen(true)}
        >
          <span>＋</span> New task
        </button>
      </header>

      <div className="tasks-summary">
        <article>
          <span className="tasks-summary-icon purple">↗</span>
          <div>
            <small>In progress</small>
            <strong>{inProgressCount}</strong>
          </div>
        </article>

        <article>
          <span className="tasks-summary-icon amber">◷</span>
          <div>
            <small>To do</small>
            <strong>{toDoCount}</strong>
          </div>
        </article>

        <article>
          <span className="tasks-summary-icon green">✓</span>
          <div>
            <small>Completed</small>
            <strong>{completedCount}</strong>
          </div>
        </article>
      </div>

      <div className="tasks-panel">
        <div className="tasks-panel-heading">
          <div>
            <h2>
              All tasks <span className="tasks-total-count">{tasks.length}</span>
            </h2>
            <p>Manage task details and status.</p>
          </div>

          <select
            className="tasks-filter-button"
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
            aria-label="Filter tasks by status"
          >
            <option>All tasks</option>
            <option>To do</option>
            <option>In progress</option>
            <option>Completed</option>
          </select>
        </div>

        <div className="tasks-table-wrap">
          <table className="tasks-table">
            <thead>
              <tr>
                <th>Task</th>
                <th>Status</th>
                <th>Due date</th>
                <th>Actions</th>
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
                        aria-label={task.status === "Completed" ? "Mark task as not completed" : "Mark task as completed"}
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
                      {task.status}
                    </span>
                  </td>

                  <td className="task-due-date">{task.due || "—"}</td>

                  <td>
                    <div className="task-row-actions">
                      <button
                        type="button"
                        onClick={() => changeTaskData(task.id)}
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteTask(task.id)}
                      >
                        Delete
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
                  ? "No tasks yet"
                  : `No ${statusFilter.toLowerCase()} tasks`}
              </strong>
              <p>
                {statusFilter === "All tasks"
                  ? "Create a task to start tracking work."
                  : "Try another status filter."}
              </p>
              {statusFilter === "All tasks" && (
                <button
                  type="button"
                  onClick={() => setIsAddOpen(true)}
                >
                  Create your first task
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
                <span className="tasks-eyebrow">TASK MANAGEMENT</span>
                <h2 id="add-task-title">New task</h2>
                <p>Create a task for your workspace.</p>
              </div>

              <button
                type="button"
                className="tasks-modal-close"
                aria-label="Close"
                onClick={() => setIsAddOpen(false)}
              >
                ×
              </button>
            </header>

            <form onSubmit={addTask}>
              <label htmlFor="new-task-title">Task name</label>
              <input
                id="new-task-title"
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                placeholder="Prepare project brief"
                required
              />

              <label htmlFor="new-task-description">Description</label>
              <textarea
                id="new-task-description"
                rows={3}
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                placeholder="Add a short description"
              />

              <div className="tasks-client-picker">
                <label htmlFor="task-clients">Client</label>
                <div className="tasks-client-select-wrap">
                  <span aria-hidden="true">♧</span>
                  <select
                    id="task-clients"
                    value={selectedClientId}
                    onChange={(event) => setSelectedClientId(event.target.value)}
                  >
                    <option value="">Choose a client</option>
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
                    <span><small>CLIENT ATTACHED</small><strong>{clientsList.find((item) => String(item.id) === selectedClientId)?.name}</strong></span>
                    <span className="tasks-client-check" aria-hidden="true">✓</span>
                  </div>
                )}
              </div>

              <div className="tasks-form-grid">
                <div>
                  <label htmlFor="new-task-status">Status</label>
                  <select
                    id="new-task-status"
                    value={status}
                    onChange={(event) =>
                      setStatus(event.target.value as Task["status"])
                    }
                  >
                    <option>To do</option>
                    <option>In progress</option>
                    <option>Completed</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="new-task-due">Due date</label>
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
                  Cancel
                </button>
                <button type="submit" className="tasks-save-button">
                  Create task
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
                <span className="tasks-eyebrow">TASK MANAGEMENT</span>
                <h2 id="edit-task-title">Edit task</h2>
                <p>Keep task information up to date.</p>
              </div>

              <button
                type="button"
                className="tasks-modal-close"
                aria-label="Close"
                onClick={() => setIsEditOpen(false)}
              >
                ×
              </button>
            </header>

            <form onSubmit={updateTask}>
              <label htmlFor="edit-task-title-input">Task name</label>
              <input
                id="edit-task-title-input"
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                required
              />

              <label htmlFor="edit-task-description">Description</label>
              <textarea
                id="edit-task-description"
                rows={3}
                value={description}
                onChange={(event) => setDescription(event.target.value)}
              />

              <div className="tasks-form-grid">
                <div>
                  <label htmlFor="edit-task-status">Status</label>
                  <select
                    id="edit-task-status"
                    value={status}
                    onChange={(event) =>
                      setStatus(event.target.value as Task["status"])
                    }
                  >
                    <option>To do</option>
                    <option>In progress</option>
                    <option>Completed</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="edit-task-due">Due date</label>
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
                  Cancel
                </button>
                <button type="submit" className="tasks-save-button">
                  Save changes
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
