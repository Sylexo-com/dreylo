type FolderEventListener = (serverId: string) => void;

let listener: FolderEventListener | null = null;

export function onCreateFolder(fn: FolderEventListener) {
  listener = fn;
}

export function emitCreateFolder(serverId: string) {
  listener?.(serverId);
}
