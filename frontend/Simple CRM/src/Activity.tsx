import DashboardIcon from "./DashboardIcon";
import { EventTime } from "./OrbitStats";
import { useState } from "react";
import "./Activity.css";

export interface ActivityRecord {
  id?: number;
  username?: string;
  action?: string;
}

export default function Activity({ events, status }: { events: ActivityRecord[]; status: string }) {
  const [query, setQuery] = useState("");
  const search = query.trim().toLowerCase();
  const rows = events.filter(item =>
    [item.username, item.action].join(" ").toLowerCase().includes(search)
  );

  return (
    <section className="activity-page">
      <h1>История уведомлений</h1>
      <div className="activity-panel">
        <div className="activity-tools">
          <strong>Действия пользователей</strong>
          <input type="search" aria-label="Поиск по имени или действию" placeholder="Имя или действие" value={query} onChange={event => setQuery(event.target.value)} />
        </div>
        {rows.map((item, index) => {
          const { id, username, action } = item;
          const category = action?.startsWith("Проект") ? "projects" : action?.startsWith("Задача") ? "tasks"
            : action?.startsWith("Клиент") ? "clients" : "activity";
          return (
            <article className="activity-row" data-kind={category} key={id ?? `live-${rows.length-index}`}>
              <span className="timeline-node"><DashboardIcon name={category} /></span>
              <div className="activity-icon" aria-hidden="true">{username?.slice(0, 2).toUpperCase() || "•"}</div>
              <div><strong>{username || "Автор не указан"}</strong><p>{action || "Действие не сохранено"}</p></div>
              <EventTime item={item} />
            </article>
          );
        })}
        {status === "loading" && <div className="activity-empty">Загрузка…</div>}
        {status === "error" && <div className="activity-empty">Не удалось загрузить историю</div>}
        {status === "ready" && !rows.length && <div className="activity-empty">{search ? "Ничего не найдено" : "Уведомлений пока нет"}</div>}
      </div>
    </section>
  );
}
