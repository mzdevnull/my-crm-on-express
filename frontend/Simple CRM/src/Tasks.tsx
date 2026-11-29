import { useEffect, useMemo, useState } from "react";
import "./Tasks.css";

type TaskStatus = "In progress" | "To do" | "Completed";

interface Task {
  id: number;
  title: string;
  description: string | null;
  status: TaskStatus;
  due: string;
}

interface TaskForm {
  title: string;
  description: string;
  status: TaskStatus;
  due: string;
}

const API_URL = "http://localhost:3000";
const emptyForm: TaskForm = {
  title: "",
  description: "",
  status: "To do",
  due: "",
};

async function readApiResponse<T>(response: Response): Promise<T> {
  const body = await response.text();
  let data: any;
  try {
    data = JSON.parse(body);
  } catch {
    throw new Error("err");
  }
  if (!response.ok) {
    throw new Error(data?.error || data?.message || "Не удалось выполнить запрос к задачам");
  }
  return data as T;
}

function Tasks() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingTaskId, setEditingTaskId] = useState<number | null>(null);
  const [form, setForm] = useState<TaskForm>(emptyForm);
  const [statusFilter, setStatusFilter] = useState("All tasks");
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem("token");
    const headers = { Authorization: `Bearer ${token}` };

    fetch(`${API_URL}/tasks`, { headers })
      .then((response) => readApiResponse<Task[]>(response))
      .then((loadedTasks) => {
        setTasks(loadedTasks);
        setError("");
      })
      .catch((loadError: Error) => setError(loadError.message || "Не удалось загрузить задачи"))
      .finally(() => setIsLoading(false));
  }, []);

  const counts = useMemo(() => ({
    total: tasks.length,
    active: tasks.filter((task) => task.status === "In progress").length,
    waiting: tasks.filter((task) => task.status === "To do").length,
    completed: tasks.filter((task) => task.status === "Completed").length,
  }), [tasks]);

  const filteredTasks = tasks.filter((task) =>
    statusFilter === "All tasks" || task.status === statusFilter,
  );

  function openCreateModal() {
    setEditingTaskId(null);
    setForm(emptyForm);
    setError("");
    setIsModalOpen(true);
  }

  function openEditModal(task: Task) {
    setEditingTaskId(task.id);
    setForm({
      title: task.title,
      description: task.description || "",
      status: task.status,
      due: task.due || "",
    });
    setError("");
    setIsModalOpen(true);
  }

  async function saveTask(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    const token = localStorage.getItem("token");
    const method = editingTaskId === null ? "POST" : "PATCH";
    const url = editingTaskId === null ? `${API_URL}/tasks` : `${API_URL}/tasks/${editingTaskId}`;

    try {
      const response = await fetch(url, {
        method,
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(form),
      });
      const data = await readApiResponse<Task>(response);

      if (editingTaskId === null) {
        setTasks((current) => [data, ...current]);
      } else {
        setTasks((current) => current.map((task) => task.id === editingTaskId ? data : task));
      }
      setIsModalOpen(false);
      setEditingTaskId(null);
      setForm(emptyForm);
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Could not save task");
    }
  }

  async function deleteTask(taskId: number) {
    const token = localStorage.getItem("token");
    try {
      const response = await fetch(`${API_URL}/tasks/${taskId}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });
      await readApiResponse<{ deletedTask: Task }>(response);
      setTasks((current) => current.filter((task) => task.id !== taskId));
      setError("");
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : "Could not delete task");
    }
  }

  return (
    <section className="tasks-page">
      <header className="tasks-heading">
        <div>
          <span className="tasks-eyebrow">WORKSPACE</span>
          <h1>Tasks</h1>
          <p>Create tasks and keep track of their progress.</p>
        </div>
        <button className="tasks-add-button" type="button" onClick={openCreateModal}>
          <span>＋</span> New task
        </button>
      </header>

      <div className="tasks-summary">
        <article><span className="tasks-summary-icon purple">↗</span><div><small>In progress</small><strong>{counts.active}</strong></div></article>
        <article><span className="tasks-summary-icon amber">◷</span><div><small>To do</small><strong>{counts.waiting}</strong></div></article>
        <article><span className="tasks-summary-icon green">✓</span><div><small>Completed</small><strong>{counts.completed}</strong></div></article>
      </div>

      <div className="tasks-panel">
        <div className="tasks-panel-heading">
          <div><h2>All tasks <span className="tasks-total-count">{counts.total}</span></h2><p>Manage task details and status.</p></div>
          <select className="tasks-filter-button" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)} aria-label="Filter tasks by status">
            <option>All tasks</option>
            <option>To do</option>
            <option>In progress</option>
            <option>Completed</option>
          </select>
        </div>
        {error && !isModalOpen && <div className="tasks-error" role="alert">{error}</div>}
        <div className="tasks-table-wrap">
          <table className="tasks-table">
            <thead><tr><th>Task</th><th>Status</th><th>Due date</th><th>Actions</th></tr></thead>
            <tbody>
              {filteredTasks.map((task) => (
                <tr key={task.id}>
                  <td><div className="task-title-cell"><span className={`task-check ${task.status === "Completed" ? "checked" : ""}`}>{task.status === "Completed" ? "✓" : ""}</span><div><strong>{task.title}</strong>{task.description && <small className="task-description-cell">{task.description}</small>}</div></div></td>
                  <td><span className={`task-status-tag ${task.status.toLowerCase().replace(" ", "-")}`}><i />{task.status}</span></td>
                  <td className="task-due-date">{task.due || "—"}</td>
                  <td><div className="task-row-actions"><button type="button" onClick={() => openEditModal(task)}>Edit</button><button type="button" onClick={() => deleteTask(task.id)}>Delete</button></div></td>
                </tr>
              ))}
            </tbody>
          </table>
          {!isLoading && filteredTasks.length === 0 && (
            <div className="tasks-empty-state">
              <span className="tasks-empty-icon">✓</span>
              <strong>{statusFilter === "All tasks" ? "No tasks yet" : `No ${statusFilter.toLowerCase()} tasks`}</strong>
              <p>{statusFilter === "All tasks" ? "Create a task to start tracking work." : "Try another status filter."}</p>
              {statusFilter === "All tasks" && <button type="button" onClick={openCreateModal}>Create your first task</button>}
            </div>
          )}
          {isLoading && <div className="tasks-loading">Loading tasks…</div>}
        </div>
      </div>

      {isModalOpen && (
        <div className="tasks-modal-backdrop" onClick={() => setIsModalOpen(false)}>
          <section className="tasks-modal" role="dialog" aria-modal="true" aria-labelledby="task-modal-title" onClick={(event) => event.stopPropagation()}>
            <header className="tasks-modal-header">
              <div><span className="tasks-eyebrow">TASK MANAGEMENT</span><h2 id="task-modal-title">{editingTaskId === null ? "Create task" : "Edit task"}</h2><p>Fill in the task details below.</p></div>
              <button type="button" className="tasks-modal-close" aria-label="Close" onClick={() => setIsModalOpen(false)}>×</button>
            </header>
            <form onSubmit={saveTask}>
              <label htmlFor="task-title">Task name</label>
              <input id="task-title" value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} placeholder="Prepare project brief" required />

              <label htmlFor="task-description">Description</label>
              <textarea id="task-description" rows={3} value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} placeholder="Add a short description" />

              <div className="tasks-form-grid">
                <div><label htmlFor="task-status">Status</label><select id="task-status" value={form.status} onChange={(event) => setForm({ ...form, status: event.target.value as TaskStatus })}><option>To do</option><option>In progress</option><option>Completed</option></select></div>
                <div><label htmlFor="task-due">Due date</label><input id="task-due" type="date" value={form.due} onChange={(event) => setForm({ ...form, due: event.target.value })} /></div>
              </div>

              {error && <p className="tasks-form-error" role="alert">{error}</p>}
              <footer className="tasks-modal-actions"><button type="button" className="tasks-cancel-button" onClick={() => setIsModalOpen(false)}>Cancel</button><button type="submit" className="tasks-save-button">{editingTaskId === null ? "Create task" : "Save changes"}</button></footer>
            </form>
          </section>
        </div>
      )}
    </section>
  );
}

export default Tasks;
