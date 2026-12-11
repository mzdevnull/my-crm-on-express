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
    const controller = new AbortController();
    async function load() {
      try {
        const response = await fetch(`${API_URL}${path}`, {
          headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
          signal: controller.signal,
        });
        if (!response.ok) throw new Error("User request failed");
        const list: WorkspaceUser[] = await response.json();
        if (!controller.signal.aborted) setUsers(list);
      } catch {
        if (!controller.signal.aborted) setFailed(true);
      }
    }

    void load();
    return () => controller.abort();
  }, [path]);

  return { users, setUsers, failed };
}
