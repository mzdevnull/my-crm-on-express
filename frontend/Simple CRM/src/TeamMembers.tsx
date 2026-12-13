import { API_URL } from "./api";
import { useRef, useState,useEffect } from "react";
import { useUserList, type WorkspaceUser } from "./useUserList";
import "./TeamMembers.css";

const membersPath = "/team/members";
const colors = ["#594491", "#245970", "#804456", "#38634e", "#865331"];

function Avatar({ name }: { name: string }) {
  const initial = Array.from(name)[0] || "?";
  const color = colors[(initial.codePointAt(0) ?? 0) % colors.length];
  return (
    <span aria-hidden="true" className="member-avatar" style={{ backgroundColor: color }}>
      {initial.toUpperCase()}
    </span>
  );
}

export default function TeamMembers() {
  const dialog = useRef<HTMLDialogElement>(null);
  const [expandedName, setExpandedName] = useState<number | null>(null);
  const [query, setQuery] = useState("");
  const { users, failed } = useUserList("/users");
  const { users: members, setUsers: setMembers, failed: loadFailed } = useUserList(membersPath);
  const [pending, setPending] = useState<number[]>([]);
  const [addError, setAddError] = useState("");
  const [drafts, setDrafts] = useState<Record<number, string>>({});
  const [invitations, setInvitations] = useState<{ senderId: number; content: string }[]>([]);
  const [notice, setNotice] = useState<{ content: string } | null>(null);
const socket = useRef<WebSocket | null>(null);

useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(null), 5000);
    return () => window.clearTimeout(timer);
}, [notice]);

useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token) return;

    socket.current = new WebSocket(
        'ws://localhost:3000?token=' + encodeURIComponent(token)
    );

    socket.current.onmessage = function (event) {
        try {
          const message = JSON.parse(event.data);
          console.log('work message', message);
          if (typeof message.senderId === 'number' && typeof message.content === 'string') {
            setInvitations(current => [...current, message]);
            setNotice({ content: message.content || 'Приглашение в команду' });
          }
        } catch {
          console.error('Invalid invitation message');
        }
    };

    return () => socket.current?.close();
}, []);
    function sendMemberInvitation(id: number,content: string) {
      const token = localStorage.getItem('token')
      if (!token) return;
      const socket = new WebSocket('ws://localhost:3000?token=' + encodeURIComponent(token))

      socket.onopen = () => {
        console.log('work open');
        socket.send(JSON.stringify({
          receiverId: id,
          content: content
        }))
      };

      socket.onmessage = function (event) {
        const message = JSON.parse(event.data)
        console.log('work message', message);
      }
      
    }



  async function addMember(id: number) {
    setPending(current => [...current, id]);
    setAddError("");
    try {
      const response = await fetch(`${API_URL}${membersPath}`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${localStorage.getItem("token")}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ userId: id }),
      });
      if (!response.ok) throw new Error("Failed to add member");
      const member: WorkspaceUser = await response.json();
      setMembers(current => {
        if (!current || current.some(item => item.id === member.id)) return current;
        return [...current, member];
      });
    } catch {
      setAddError("Не удалось добавить участника. Попробуйте ещё раз.");
    } finally {
      setPending(current => current.filter(value => value !== id));
    }
  }

  function openDialog() {
    setExpandedName(null);
    setQuery("");
    setAddError("");
    dialog.current?.showModal();
  }

  const ownerId = members?.find(member => member.role === "Owner")?.id;
  const search = query.trim().toLowerCase();
  const matches = users?.filter(user =>
    user.id !== ownerId && user.username.toLowerCase().includes(search)
  );

  let teamStatus = "Загрузка команды…";
  if (loadFailed) teamStatus = "Не удалось загрузить команду.";
  if (members) teamStatus = `Участников: ${members.length}`;

  return (
    <section className="member-page">
      <div role="status">
        {notice && <div className="project-toast"><span aria-hidden="true">✉</span>{notice.content}</div>}
      </div>
      <header className="member-heading">
        <div>
          <h1>Команда</h1>
          <p aria-live="polite">{teamStatus}</p>
        </div>
        <button type="button" className="add-client-button" disabled={!members} onClick={openDialog}>
          + Добавить участника
        </button>
      </header>

      {invitations.length > 0 && (
        <section aria-label="Приглашения" aria-live="polite">
          <h2>Приглашения</h2>
          <ul className="member-panel">
            {invitations.map((invitation, index) => (
              <li className="member-row" key={index}>
                <strong className="member-name">
                  {users?.find(user => user.id === invitation.senderId)?.username ?? `Пользователь №${invitation.senderId}`}
                </strong>
                <span>{invitation.content || 'Приглашение в команду'}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <ul className="member-panel">
        {members?.map(({ id, username, role }) => (
          <li key={id} className="member-row">
            <Avatar name={username} />
            <strong className="member-name" title={username}>{username}</strong>
            {role === "Owner" && <small>Вы</small>}
            <span className="member-role">{role === "Owner" ? "Владелец" : "Участник"}</span>
          </li>
        ))}
      </ul>

      <dialog ref={dialog} className="member-dialog" aria-labelledby="add-member-title">
        <div className="member-heading">
          <h2 id="add-member-title">Добавить участника</h2>
          <button
            type="button"
            className="member-close"
            aria-label="Закрыть"
            onClick={() => dialog.current?.close()}
          >
            ×
          </button>
        </div>
        <input
          type="search"
          autoFocus
          aria-label="Поиск по имени"
          placeholder="Поиск по имени"
          value={query}
          onChange={event => setQuery(event.target.value)}
        />

        {addError && <p role="alert">{addError}</p>}
        {failed && <p role="alert">Не удалось загрузить пользователей.</p>}
        {!failed && !matches && <p role="status">Загрузка пользователей…</p>}
        {!failed && matches?.length === 0 && <p role="status">Пользователи не найдены.</p>}

        {!failed && matches && matches.length > 0 && (
          <ul className="member-results">
            {matches.map(({ id, username }) => {
              const isAdded = members?.some(member => member.id === id);
              const isPending = pending.includes(id);
              let label = "Добавить";
              if (isAdded) label = "Добавлен";
              else if (isPending) label = "Добавление…";

              return (
                <li key={id} className="member-row">
                  <Avatar name={username} />
                  <button
                    className="member-name"
                    type="button"
                    title={username}
                    aria-expanded={expandedName === id}
                    onClick={() => setExpandedName(current => current === id ? null : id)}
                  >
                    {username}
                  </button>
                  <button
                    type="button"
                    className="member-add"
                    disabled={isAdded || isPending}
                    onClick={() => {
                      addMember(id);
                      sendMemberInvitation(id, drafts[id] ?? "");
                    }}
                  >
                    {label}
                  </button>
                  <input
                    type="text"
                    placeholder="Текст приглашения"
                    aria-label={`Приглашение для ${username}`}
                    value={drafts[id] ?? ""}
                    onChange={event => {
                      const text = event.target.value;
                      setDrafts(current => ({ ...current, [id]: text }));
                    }}
                  />

                </li>
              );
            })}
          </ul>
        )}
      </dialog>
    </section>
  );
}
