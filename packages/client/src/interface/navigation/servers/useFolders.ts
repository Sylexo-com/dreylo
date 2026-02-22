import { createResource, createSignal } from "solid-js";

const FOLDERS_API = "/profile-api/api/folders";

export interface ServerFolderData {
  id: string;
  name: string;
  color: string;
  server_ids: string[];
}

export interface FolderState {
  folders: ServerFolderData[];
  server_order: string[];
}

let _authHeader: [string, string] | null = null;
export function setFoldersAuth(header: [string, string]) {
  _authHeader = header;
}

async function fetchFolders(userId: string): Promise<FolderState> {
  try {
    const res = await fetch(`${FOLDERS_API}/${userId}`);
    if (!res.ok) return { folders: [], server_order: [] };
    return res.json();
  } catch {
    return { folders: [], server_order: [] };
  }
}

async function saveFolders(state: FolderState): Promise<void> {
  if (!_authHeader) return;
  try {
    await fetch(`${FOLDERS_API}/me`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        [_authHeader[0]]: _authHeader[1],
      },
      body: JSON.stringify(state),
    });
  } catch (e) {
    console.error("Failed to save folders", e);
  }
}

export function useFolders(userId: () => string | undefined) {
  const [state, { mutate }] = createResource(userId, fetchFolders);

  function apply(fn: (s: FolderState) => FolderState) {
    const current = state() ?? { folders: [], server_order: [] };
    const next = fn(current);
    mutate(next);
    saveFolders(next);
  }

  function createFolder(serverId: string, name = "New Folder", allServerIds: string[] = []) {
    apply((s) => {
      const id = "folder:" + Math.random().toString(36).slice(2, 9);
      const newFolder: ServerFolderData = { id, name, color: "#5865F2", server_ids: [serverId] };
      // Initialize server_order with all servers if empty
      const baseOrder = s.server_order.length > 0 ? s.server_order : allServerIds;
      const idx = baseOrder.indexOf(serverId);
      const newOrder = baseOrder.filter(x => x !== serverId);
      newOrder.splice(idx >= 0 ? idx : newOrder.length, 0, id);
      return { folders: [...s.folders, newFolder], server_order: newOrder };
    });
  }

  function renameFolder(folderId: string, name: string) {
    apply((s) => ({
      ...s,
      folders: s.folders.map(f => f.id === folderId ? { ...f, name } : f),
    }));
  }

  function deleteFolder(folderId: string) {
    apply((s) => {
      const folder = s.folders.find(f => f.id === folderId);
      if (!folder) return s;
      const idx = s.server_order.indexOf(folderId);
      const newOrder = s.server_order.filter(x => x !== folderId);
      newOrder.splice(idx >= 0 ? idx : newOrder.length, 0, ...folder.server_ids);
      return { folders: s.folders.filter(f => f.id !== folderId), server_order: newOrder };
    });
  }

  function addServerToFolder(folderId: string, serverId: string) {
    apply((s) => ({
      folders: s.folders.map(f => f.id === folderId && !f.server_ids.includes(serverId)
        ? { ...f, server_ids: [...f.server_ids, serverId] } : f),
      server_order: s.server_order.filter(x => x !== serverId),
    }));
  }

  function removeServerFromFolder(folderId: string, serverId: string) {
    apply((s) => {
      const folder = s.folders.find(f => f.id === folderId);
      if (!folder) return s;
      const idx = s.server_order.indexOf(folderId);
      const newOrder = [...s.server_order];
      newOrder.splice(idx + 1, 0, serverId);
      return {
        folders: s.folders.map(f => f.id === folderId
          ? { ...f, server_ids: f.server_ids.filter(x => x !== serverId) } : f),
        server_order: newOrder,
      };
    });
  }

  return { state, createFolder, renameFolder, deleteFolder, addServerToFolder, removeServerFromFolder };
}
