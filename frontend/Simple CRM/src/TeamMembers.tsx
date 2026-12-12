import { API_URL } from "./api";
import { useRef, useState } from "react";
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
  const [query, setQuery] = useState("");
  const { users, failed } = useUserList("/users");
  const { users: members, setUsers: setMembers, failed: loadFailed } = useUserList(membersPath);
  const [pending, setPending] = useState<number[]>([]);
  const [addError, setAddError] = useState("");
   const [invitationText, setInvitationText] = useState('');

    function sendMemberInvitation(id: number,content: string) {
      const token = localStorage.getItem('token')
      if (!token) return;
      const socket = new WebSocket('ws://localhost:3000?token=' + encodeURIComponent(token))

      socket.onopen = () => {
        console.log('work open');
      };

      socket.onmessage = function (event) {
        const message = JSON.parse(event.data)
        console.log('work message', message);
      }
      if (socket && socket.readyState != WebSocket.OPEN) {
        console.log('no connection');
        return;

      }
      else {
        socket.send(JSON.stringify({
          receiverId: id,
          content: content
        }))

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
      setAddError("Couldn’t add member. Try again.");
    } finally {
      setPending(current => current.filter(value => value !== id));
    }
  }

  function openDialog() {
    setQuery("");
    setAddError("");
    dialog.current?.showModal();
  }

  const ownerId = members?.find(member => member.role === "Owner")?.id;
  const search = query.trim().toLowerCase();
  const matches = users?.filter(user =>
    user.id !== ownerId && user.username.toLowerCase().includes(search)
  );

  let teamStatus = "Loading team members…";
  if (loadFailed) teamStatus = "Couldn’t load team members.";
  if (members) teamStatus = `${members.length} members`;

  return (
    <section className="member-page">
      <header className="member-heading">
        <div>
          <h1>Team Members</h1>
          <p aria-live="polite">{teamStatus}</p>
        </div>
        <button type="button" className="add-client-button" disabled={!members} onClick={openDialog}>
          + Add member
        </button>
      </header>

      <ul className="member-panel">
        {members?.map(({ id, username, role }) => (
          <li key={id} className="member-row">
            <Avatar name={username} />
            <strong className="member-name">{username}</strong>
            {role === "Owner" && <small>You</small>}
            <span className="member-role">{role}</span>
          </li>
        ))}
      </ul>

      <dialog ref={dialog} className="member-dialog" aria-labelledby="add-member-title">
        <div className="member-heading">
          <h2 id="add-member-title">Add member</h2>
          <button
            type="button"
            className="member-close"
            aria-label="Close"
            onClick={() => dialog.current?.close()}
          >
            ×
          </button>
        </div>
        <input
          type="search"
          autoFocus
          aria-label="Search by username"
          placeholder="Search by username"
          value={query}
          onChange={event => setQuery(event.target.value)}
        />

        {addError && <p role="alert">{addError}</p>}
        {failed && <p role="alert">Couldn’t load users.</p>}
        {!failed && !matches && <p role="status">Loading users…</p>}
        {!failed && matches?.length === 0 && <p role="status">No users found.</p>}

        {!failed && matches && matches.length > 0 && (
          <ul className="member-results">
            {matches.map(({ id, username }) => {
              const isAdded = members?.some(member => member.id === id);
              const isPending = pending.includes(id);
              let label = "Add";
              if (isAdded) label = "Added";
              else if (isPending) label = "Adding…";

              return (
                <li key={id} className="member-row">
                  <Avatar name={username} />
                  <strong className="member-name">{username}</strong>
                  <button
                    type="button"
                    className="member-add"
                    disabled={isAdded || isPending}
                    onClick={() => {
                      addMember(id);
                      sendMemberInvitation(id,invitationText);
                    }}
                  >
                    {label}
                  </button>
                  <input
        type="text"
        placeholder="Invitation:"
        value={invitationText}
        onChange={(e) => setInvitationText(e.target.value)}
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
