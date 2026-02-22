import { Accessor, For, JSX, Show, createEffect, createMemo, createSignal } from "solid-js";
import { Portal } from "solid-js/web";

import { Trans } from "@lingui-solid/solid/macro";
import { Channel, Server, User } from "stoat.js";
import { cva } from "styled-system/css";
import { styled } from "styled-system/jsx";

import { useClient } from "@revolt/client";
import { CONFIGURATION } from "@revolt/common";
import { KeybindAction, createKeybind } from "@revolt/keybinds";
import { useModals } from "@revolt/modal";
import { useNavigate } from "@revolt/routing";
import { useState } from "@revolt/state";
import { Avatar, Column, Text, Time, Unreads, UserStatus } from "@revolt/ui";

import MdAdd from "@material-design-icons/svg/filled/add.svg?component-solid";
import MdExplore from "@material-design-icons/svg/filled/explore.svg?component-solid";
import MdHome from "@material-design-icons/svg/filled/home.svg?component-solid";
import MdSettings from "@material-design-icons/svg/filled/settings.svg?component-solid";

import { Tooltip } from "../../../../components/ui/components/floating";
import { ContextMenu, ContextMenuButton, ContextMenuDivider } from "@revolt/app/menus/ContextMenu";
import { Draggable } from "../../../../components/ui/components/utils/Draggable";
import { useFolders, setFoldersAuth } from "./useFolders";
import { onCreateFolder } from "../../../../components/app/folderEvents";
import { css } from "styled-system/css";

import { Symbol } from "@revolt/ui/components/utils/Symbol";
import { UserMenu } from "./UserMenu";

interface Props {
  /**
   * Ordered server list
   */
  orderedServers: Server[];

  /**
   * Set server ordering
   * @param ids List of IDs
   */
  setServerOrder: (ids: string[]) => void;

  /**
   * Unread conversations list
   */
  unreadConversations: Channel[];

  /**
   * Current logged in user
   */
  user: User;

  /**
   * Selected server id
   */
  selectedServer: Accessor<string | undefined>;

  /**
   * Create or join server
   */
  onCreateOrJoinServer(): void;

  /**
   * Menu generator
   */
  menuGenerator: (target: Server | Channel) => JSX.Directives["floating"];
}

/**
 * Server list sidebar component
 */
export const ServerList = (props: Props) => {
  const state = useState();
  const client = useClient();
  const navigate = useNavigate();
  const { openModal } = useModals();

  const navigateServer = (byOffset: number) => {
    const serverId = props.selectedServer();
    if (serverId == null && props.orderedServers.length) {
      if (byOffset === 1) {
        navigate(`/server/${props.orderedServers[0].id}`);
      } else {
        navigate(
          `/server/${props.orderedServers[props.orderedServers.length - 1].id}`,
        );
      }
      return;
    }

    const currentServerIndex = props.orderedServers.findIndex(
      (server) => server.id === serverId,
    );

    const nextIndex = currentServerIndex + byOffset;

    if (nextIndex === -1) {
      return navigate("/app");
    }

    // this will wrap the index around
    const nextServer = props.orderedServers.at(
      nextIndex % props.orderedServers.length,
    );

    if (nextServer) {
      navigate(`/server/${nextServer.id}`);
    }
  };

  createKeybind(KeybindAction.NAVIGATION_SERVER_UP, () => navigateServer(-1));
  createKeybind(KeybindAction.NAVIGATION_SERVER_DOWN, () => navigateServer(1));

  // Folder system
  const userId = () => client().user?.id;
  const { state: folderState, createFolder, renameFolder, deleteFolder, addServerToFolder, removeServerFromFolder } = useFolders(userId);
  createEffect(() => {
    const a = client().authenticationHeader;
    if (a) setFoldersAuth(a);
  });

  // Listen for folder creation events from context menu
  onCreateFolder((serverId) => {
    // Check if server is already in a folder
    const fs = folderState();
    if (fs) {
      const inFolder = fs.folders.find(f => f.server_ids.includes(serverId));
      if (inFolder) return; // already in folder
    }
    createFolder(serverId, "New Folder", props.orderedServers.map(s => s.id));
  });

  const orderedItems = createMemo(() => {
    const fs = folderState();
    if (!fs || !fs.server_order.length) {
      return props.orderedServers.map(s => ({ type: "server" as const, server: s }));
    }
    const folderMap = new Map(fs.folders.map(f => [f.id, f]));
    const serverMap = new Map(props.orderedServers.map(s => [s.id, s]));
    const items: any[] = [];
    for (const id of fs.server_order) {
      if (id.startsWith("folder:")) {
        const folder = folderMap.get(id);
        if (!folder) continue;
        const servers = folder.server_ids.map((sid: string) => serverMap.get(sid)).filter(Boolean);
        items.push({ type: "folder", folder, servers });
      } else {
        const server = serverMap.get(id);
        if (server) items.push({ type: "server", server });
      }
    }
    const inOrder = new Set(fs.server_order.flatMap((id: string) =>
      id.startsWith("folder:") ? (folderMap.get(id)?.server_ids ?? []) : [id]
    ));
    for (const server of props.orderedServers) {
      if (!inOrder.has(server.id)) items.push({ type: "server", server });
    }
    return items;
  });

  const homeNotifications = createMemo(() => {
    return client().users.filter((user) => user.relationship === "Incoming")
      .length;
  });

  // Ref for floating menu
  const [menuButton, setMenuButton] = createSignal<HTMLDivElement>();

  return (
    <ServerListBase>
      <div use:invisibleScrollable={{ direction: "y", class: listBase() }}>
        <a
          class={entryContainer({
            indicator: !props.selectedServer() ? "selected" : undefined,
          })}
          href="/app"
          use:floating={{
            tooltip: {
              content: `You have ${homeNotifications()} pending friend requests.`,
              placement: "right",
            },
          }}
        >
          <Avatar
            size={42}
            fallback={<MdHome />}
            holepunch={homeNotifications() ? "top-right" : undefined}
            overlay={
              <Show when={homeNotifications()}>
                <Unreads.Graphic
                  unread={homeNotifications() !== 0}
                  count={homeNotifications()}
                />
              </Show>
            }
          />
        </a>
        <Tooltip
          placement="right"
          content={() => (
            <Column>
              <span>{props.user.username}</span>
              <Text class="label" size="small">
                {props.user.presence}
              </Text>
            </Column>
          )}
          aria={props.user.username}
        >
          <a ref={setMenuButton} class={entryContainer()}>
            <Avatar
              size={42}
              src={props.user.avatarURL}
              holepunch={"bottom-right"}
              overlay={<UserStatus.Graphic status={props.user.presence} />}
              interactive
            />
          </a>
          <UserMenu anchor={menuButton} />
        </Tooltip>
        <For each={props.unreadConversations.slice(0, 9)}>
          {(conversation) => (
            <Tooltip placement="right" content={conversation.displayName}>
              <a
                class={entryContainer()}
                use:floating={props.menuGenerator(conversation)}
                href={`/channel/${conversation.id}`}
              >
                <Avatar
                  size={42}
                  // TODO: fix this
                  src={conversation.iconURL}
                  holepunch={conversation.unread ? "top-right" : "none"}
                  overlay={
                    <>
                      <Show when={conversation.unread}>
                        <Unreads.Graphic
                          count={conversation.mentions?.size ?? 0}
                          unread
                        />
                      </Show>
                    </>
                  }
                  fallback={
                    conversation.name ?? conversation.recipient?.username
                  }
                  interactive
                />
              </a>
            </Tooltip>
          )}
        </For>
        <Show when={props.unreadConversations.length > 9}>
          <a class={entryContainer()} href={`/`}>
            <Avatar
              size={42}
              fallback={<>+{props.unreadConversations.length - 9}</>}
            />
          </a>
        </Show>
        <LineDivider />
        <For each={orderedItems()}>
          {(item) => (
            <>
              <Show when={item.type === "folder"}>
                <FolderItem
                  folder={(item as any).folder}
                  servers={(item as any).servers}
                  allServers={props.orderedServers}
                  selectedServer={props.selectedServer}
                  menuGenerator={props.menuGenerator}
                  onRename={(name) => renameFolder((item as any).folder.id, name)}
                  onDelete={() => deleteFolder((item as any).folder.id)}
                  onAddServer={(sid) => addServerToFolder((item as any).folder.id, sid)}
                  onRemoveServer={(sid) => removeServerFromFolder((item as any).folder.id, sid)}
                  state={state}
                />
              </Show>
              <Show when={item.type === "server"}>
                <ServerEntry
                  server={(item as any).server}
                  selectedServer={props.selectedServer}
                  menuGenerator={props.menuGenerator}
                  state={state}
                  onCreateFolder={() => createFolder([(item as any).server.id])}
                />
              </Show>
            </>
          )}
        </For>
        <Tooltip placement="right" content={"Create or join a server"}>
          <a
            class={entryContainer()}
            onClick={() => props.onCreateOrJoinServer()}
          >
            <Avatar size={42} fallback={<MdAdd />} />
          </a>
        </Tooltip>
        <Show when={CONFIGURATION.IS_STOAT}>
          <Tooltip placement="right" content={"Find new servers to join"}>
            <a
              href={state.layout.getLastActiveDiscoverPath()}
              class={entryContainer()}
            >
              <Avatar size={42} fallback={<MdExplore />} />
            </a>
          </Tooltip>
        </Show>
      </div>
      <Shadow>
        <div />
      </Shadow>
      <Tooltip placement="right" content="Settings">
        <a
          class={entryContainer()}
          onClick={() => openModal({ type: "settings", config: "user" })}
        >
          <Avatar size={42} fallback={<MdSettings />} interactive />
        </a>
      </Tooltip>
    </ServerListBase>
  );
};

/**
 * Server list container
 */
const ServerListBase = styled("div", {
  base: {
    display: "flex",
    flexDirection: "column",

    fill: "var(--md-sys-color-on-surface)",
  },
});

/**
 * Container around list of servers
 */
const listBase = cva({
  base: {
    flexGrow: 1,
  },
});

/**
 * Server entries
 */
const entryContainer = cva({
  base: {
    width: "72px",
    height: "56px",
    position: "relative",
    display: "grid",
    flexShrink: 0,
    placeItems: "center",

    "&:before": {
      content: "' '",
      position: "absolute",
      width: "12px",
      height: "0px",
      transition: "var(--transitions-fast) all",
      left: "-8px",
      borderRadius: "4px",
      background: "var(--md-sys-color-on-surface)",
    },

    "&:hover:before": {
      height: "16px",
    },
  },
  variants: {
    indicator: {
      selected: {
        "&:before": {
          height: "32px !important",
        },
      },
      alert: {
        "&:before": {
          height: "8px",
        },
      },
    },
  },
});

/**
 * Divider line between two lists
 */
const LineDivider = styled("div", {
  base: {
    height: "1px",
    flexShrink: 0,
    margin: "6px auto",
    width: "calc(100% - 24px)",
    background: "var(--md-sys-color-outline-variant)",
  },
});

/**
 * Shadow at the bottom of the list
 */
const Shadow = styled("div", {
  base: {
    height: 0,
    zIndex: 1,
    position: "relative",

    "& div": {
      height: "12px",
      marginTop: "-12px",
      position: "absolute",
      background:
        "linear-gradient(to bottom, transparent, var(--md-sys-color-surface-container-highest))",
    },
  },
});

function ServerEntry(props: {
  server: Server;
  selectedServer: Accessor<string | undefined>;
  menuGenerator: (target: Server) => JSX.Directives["floating"];
  state: any;
  onCreateFolder: () => void;
}) {
  return (
    <Tooltip
      placement="right"
      content={() => (
        <Column>
          <Text class="label" size="large">{props.server.name}</Text>
        </Column>
      )}
      aria={props.server.name}
    >
      <div
        class={entryContainer({
          indicator: props.selectedServer() === props.server.id
            ? "selected"
            : props.server.unread ? "alert" : undefined,
        })}
        use:floating={props.menuGenerator(props.server)}
      >
        <a href={props.state.layout.getLastActiveServerPath(props.server.id)}>
          <Avatar
            size={42}
            src={props.server.iconURL}
            holepunch={props.server.mentions.length ? "top-right" : "none"}
            overlay={
              <Show when={props.server.mentions.length}>
                <Unreads.Graphic count={props.server.mentions.length} unread />
              </Show>
            }
            fallback={props.server.name}
            interactive
          />
        </a>
      </div>
    </Tooltip>
  );
}

function FolderItem(props: {
  folder: any;
  servers: Server[];
  allServers: Server[];
  selectedServer: Accessor<string | undefined>;
  menuGenerator: (target: Server) => JSX.Directives["floating"];
  onRename: (name: string) => void;
  onDelete: () => void;
  onAddServer: (serverId: string) => void;
  onRemoveServer: (serverId: string) => void;
  state: any;
}) {
  const [open, setOpen] = createSignal(true);
  const [showRename, setShowRename] = createSignal(false);
  const [name, setName] = createSignal(props.folder.name);

  const hasSelected = () => props.servers.some(s => s.id === props.selectedServer());
  const hasUnread = () => props.servers.some(s => s.unread);
  const serversNotInFolder = () => props.allServers.filter(s => !props.servers.find(fs => fs.id === s.id));

  function submitRename(n: string) {
    if (n.trim()) props.onRename(n.trim());
    setShowRename(false);
  }

  let inputRef: HTMLInputElement | undefined;

  return (
    <div class={css({ position: "relative" })}>
      {/* Folder icon button */}
      <Tooltip placement="right" content={props.folder.name} aria={props.folder.name}>
        <div
          class={entryContainer({ indicator: hasSelected() ? "selected" : hasUnread() ? "alert" : undefined })}
          onClick={() => setOpen(o => !o)}
          use:floating={{
            contextMenu: () => (
              <ContextMenu>
                <ContextMenuButton onClick={() => { setName(props.folder.name); setShowRename(true); setTimeout(() => inputRef?.focus(), 50); }}>
                  ✏️ Rename Folder
                </ContextMenuButton>
                <Show when={serversNotInFolder().length > 0}>
                  <ContextMenuDivider />
                  <For each={serversNotInFolder()}>
                    {(server) => (
                      <ContextMenuButton onClick={() => props.onAddServer(server.id)}>
                        ➕ Add "{server.name}"
                      </ContextMenuButton>
                    )}
                  </For>
                </Show>
                <Show when={props.servers.length > 0}>
                  <ContextMenuDivider />
                  <For each={props.servers}>
                    {(server) => (
                      <ContextMenuButton onClick={() => props.onRemoveServer(server.id)}>
                        ➖ Remove "{server.name}"
                      </ContextMenuButton>
                    )}
                  </For>
                </Show>
                <ContextMenuDivider />
                <ContextMenuButton onClick={props.onDelete} destructive>
                  🗑️ Delete Folder
                </ContextMenuButton>
              </ContextMenu>
            ),
          }}
        >
          {/* Discord-style folder icon */}
          <div class={css({
            width: "48px", height: "48px",
            borderRadius: "16px",
            background: "var(--md-sys-color-surface-container-highest)",
            outline: `2px solid ${props.folder.color}`,
            outlineOffset: hasSelected() ? "2px" : "0px",
            display: "flex", flexDirection: "column",
            alignItems: "center", justifyContent: "center",
            gap: "1px",
            transition: "all 0.15s",
            opacity: open() ? 1 : 0.7,
            position: "relative", overflow: "hidden",
          })}>
            {/* Colored top bar like Discord */}
            <div class={css({ position: "absolute", top: 0, left: 0, right: 0, height: "14px", background: props.folder.color, opacity: 0.9 })} />
            {/* Mini server icons grid */}
            <div class={css({ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "2px", padding: "2px", marginTop: "10px", zIndex: 1 })}>
              <For each={props.servers.slice(0, 4)}>
                {(server) => (
                  <div class={css({ borderRadius: "3px", overflow: "hidden", width: "14px", height: "14px" })}>
                    <Avatar size={14} src={server.iconURL} fallback={server.name} />
                  </div>
                )}
              </For>
              <Show when={props.servers.length === 0}>
                <div class={css({ gridColumn: "1/-1", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "14px", marginTop: "4px" })}>📁</div>
              </Show>
            </div>
          </div>
        </div>
      </Tooltip>

      {/* Rename modal overlay - Portal to escape sidebar stacking context */}
      <Show when={showRename()}>
        <Portal mount={document.body}>
        <div
          class={css({ position: "fixed", inset: 0, zIndex: 9998, background: "rgba(0,0,0,0.5)", display: "flex", alignItems: "center", justifyContent: "center" })}
          onClick={() => setShowRename(false)}
        >
          <div
            class={css({ background: "var(--md-sys-color-surface-container-high)", borderRadius: "12px", padding: "20px", boxShadow: "0 16px 48px rgba(0,0,0,0.6)", minWidth: "280px", display: "flex", flexDirection: "column", gap: "12px" })}
            onClick={e => e.stopPropagation()}
          >
            <div class={css({ fontSize: "1em", fontWeight: 700, color: "var(--md-sys-color-on-surface)" })}>Rename Folder</div>
            <input
              ref={inputRef}
              value={name()}
              onInput={e => setName(e.currentTarget.value)}
              onKeyDown={e => {
                if (e.key === "Enter") submitRename(name());
                if (e.key === "Escape") setShowRename(false);
              }}
              class={css({
                padding: "10px 12px", borderRadius: "8px",
                border: "1px solid var(--md-sys-color-outline)",
                background: "var(--md-sys-color-surface-container-highest)",
                color: "var(--md-sys-color-on-surface)",
                fontSize: "1em", outline: "none", width: "100%",
              })}
            />
            <div class={css({ display: "flex", gap: "8px", justifyContent: "flex-end" })}>
              <button onClick={() => setShowRename(false)} class={css({ padding: "8px 16px", borderRadius: "6px", border: "none", background: "var(--md-sys-color-surface-container-highest)", color: "var(--md-sys-color-on-surface)", cursor: "pointer" })}>Cancel</button>
              <button onClick={() => submitRename(name())} class={css({ padding: "8px 16px", borderRadius: "6px", border: "none", background: "var(--md-sys-color-primary)", color: "var(--md-sys-color-on-primary)", cursor: "pointer", fontWeight: 600 })}>Save</button>
            </div>
          </div>
        </div>
        </Portal>
      </Show>

      {/* Expanded server list */}
      <Show when={open()}>
        <div class={css({ display: "flex", flexDirection: "column", marginBottom: "2px" })}>
          <For each={props.servers}>
            {(server) => (
              <Tooltip placement="right" content={server.name} aria={server.name}>
                <div
                  class={entryContainer({
                    indicator: props.selectedServer() === server.id ? "selected" : server.unread ? "alert" : undefined,
                  })}
                  use:floating={props.menuGenerator(server)}
                >
                  <a href={props.state.layout.getLastActiveServerPath(server.id)}>
                    <Avatar
                      size={36}
                      src={server.iconURL}
                      holepunch={server.mentions.length ? "top-right" : "none"}
                      overlay={<Show when={server.mentions.length}><Unreads.Graphic count={server.mentions.length} unread /></Show>}
                      fallback={server.name}
                      interactive
                    />
                  </a>
                </div>
              </Tooltip>
            )}
          </For>
        </div>
      </Show>
    </div>
  );
}
