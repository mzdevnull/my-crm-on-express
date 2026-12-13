import { useEffect, useState } from "react";
import { API_URL } from "./api";

export interface WorkspaceUser {
  id: number;
  username: string;
  role?: "Owner" | "Member";
}

export function useUserList(path: string) {
  const [users, setUsers] = useState<WorkspaceUser[] | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const response = await fetch(`${API_URL}${path}`, {
          headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
        });
        if (!response.ok) throw new Error("User request failed");
        const list: WorkspaceUser[] = await response.json();
        if (active) setUsers(list);
      } catch {
        if (active) setFailed(true);
      }
    }

    void load();
    return () => { active = false; };
  }, [path]);

  return { users, setUsers, failed };
}
