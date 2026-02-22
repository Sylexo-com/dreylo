import { For, Show, createSignal, createResource } from "solid-js";
import { useQuery } from "@tanstack/solid-query";
import { css } from "styled-system/css";
import { styled } from "styled-system/jsx";
import { Dialog, DialogProps, Avatar, UserStatus, IconButton, Button } from "@revolt/ui";
import { useModals } from "..";
import { useClient } from "@revolt/client";
import { Modals } from "../types";
import { useNavigate } from "@solidjs/router";
import { UserContextMenu } from "@revolt/app";
import MdEdit from "@material-design-icons/svg/filled/edit.svg?component-solid";
import MdMoreVert from "@material-design-icons/svg/filled/more_vert.svg?component-solid";
import MdCancel from "@material-design-icons/svg/filled/cancel.svg?component-solid";
import { iconSize } from "@revolt/ui";
import { dismissFloatingElements } from "@revolt/ui";
import { Markdown } from "@revolt/markdown";
import { useDreyloProfile, getBannerStyle, getAvatarRingStyle } from "../../ui/components/features/profiles/useDreyloProfile";

const SOCIAL_PATTERNS = [
  { regex: /(?:instagram\.com\/|instagram:\s*)([A-Za-z0-9_.]+)/i, platform: "Instagram", icon: "📷", base: "https://instagram.com/" },
  { regex: /(?:twitter\.com\/|x\.com\/|twitter:\s*|x:\s*)([A-Za-z0-9_]+)/i, platform: "X", icon: "🐦", base: "https://x.com/" },
  { regex: /(?:facebook\.com\/|facebook:\s*)([A-Za-z0-9_.]+)/i, platform: "Facebook", icon: "📘", base: "https://facebook.com/" },
  { regex: /(?:youtube\.com\/(?:@|c\/|user\/)|youtube:\s*)([A-Za-z0-9_-]+)/i, platform: "YouTube", icon: "▶️", base: "https://youtube.com/@" },
  { regex: /(?:tiktok\.com\/@|tiktok:\s*)([A-Za-z0-9_.]+)/i, platform: "TikTok", icon: "🎵", base: "https://tiktok.com/@" },
  { regex: /(?:twitch\.tv\/|twitch:\s*)([A-Za-z0-9_]+)/i, platform: "Twitch", icon: "🎮", base: "https://twitch.tv/" },
  { regex: /(?:github\.com\/|github:\s*)([A-Za-z0-9_-]+)/i, platform: "GitHub", icon: "💻", base: "https://github.com/" },
  { regex: /(?:steam:\s*)([A-Za-z0-9_-]+)/i, platform: "Steam", icon: "🕹️", base: "https://steamcommunity.com/id/" },
];

function parseSocials(content?: string) {
  if (!content) return [];
  return SOCIAL_PATTERNS
    .map(p => { const m = content.match(p.regex); return m ? { platform: p.platform, icon: p.icon, url: p.base + m[1] } : null; })
    .filter(Boolean) as { platform: string; icon: string; url: string }[];
}

function cleanBio(content?: string) {
  if (!content) return "";
  return content.replace(/(?:instagram|twitter|x|facebook|youtube|tiktok|twitch|github|steam):\s*[A-Za-z0-9_.@-]+/gi, "").trim();
}

export function UserProfileModal(
  props: DialogProps & Modals & { type: "user_profile" },
) {
  const { openModal } = useModals();
  const navigate = useNavigate();

  const dreylo = useDreyloProfile(() => props.user.id);
  const query = useQuery(() => ({
    queryKey: ["profile", props.user.id],
    queryFn: () => props.user.fetchProfile(),
  }));

  function openDm() {
    props.user.openDM().then((channel: any) => navigate(channel.url));
    props.onClose();
  }

  function openEdit() {
    openModal({ type: "settings", config: "user" });
    dismissFloatingElements();
  }

  return (
    <Dialog show={props.show} onClose={props.onClose} padding={0} minWidth={480}>
      <ProfileWrapper>
        {/* Banner */}
        <Banner
          style={{
            background: query.data?.animatedBannerURL ? undefined : getBannerStyle(dreylo(), false),
            "background-image": query.data?.animatedBannerURL ? `url('${query.data.animatedBannerURL}')` : undefined,
          }}
          onClick={query.data?.banner
            ? () => openModal({ type: "image_viewer", file: query.data!.banner! })
            : undefined}
          isClickable={!!query.data?.banner}
        />

        {/* Avatar + Actions row */}
        <AvatarRow>
          <AvatarBorder style={getAvatarRingStyle(dreylo(), "var(--md-sys-color-surface-container-high)")} onClick={(e) => {
            e.stopPropagation();
            if (props.user.avatar) openModal({ type: "image_viewer", file: props.user.avatar });
          }}>
            <Avatar
              src={props.user.animatedAvatarURL}
              size={88}
              overlay={<UserStatus.Graphic status={props.user.presence} />}
              interactive={!!props.user.avatar}
            />
          </AvatarBorder>

          <ActionButtons>
            <Show when={props.user.relationship === "Friend"}>
              <Button onPress={openDm}>Message</Button>
            </Show>
            <Show when={props.user.relationship === "None" && !props.user.bot}>
              <Button onPress={() => props.user.addFriend()}>Add Friend</Button>
            </Show>
            <Show when={props.user.relationship === "Incoming"}>
              <Button onPress={() => props.user.addFriend()}>Accept</Button>
              <IconButton onPress={() => props.user.removeFriend()}><MdCancel /></IconButton>
            </Show>
            <Show when={props.user.relationship === "Outgoing"}>
              <Button onPress={() => props.user.removeFriend()}>Cancel Request</Button>
            </Show>
            <Show when={props.user.self}>
              <IconButton onPress={openEdit}><MdEdit {...iconSize(16)} /></IconButton>
            </Show>
            <IconButton use:floating={{ contextMenu: () => <UserContextMenu user={props.user} />, contextMenuHandler: "click" }}>
              <MdMoreVert />
            </IconButton>
          </ActionButtons>
        </AvatarRow>

        {/* Body */}
        <Body>
          <UserName>
            <span class={css({ fontWeight: 700, fontSize: "1.2em" })}>
              {props.user.displayName ?? props.user.username}
            </span>
            <Show when={props.user.bot}>
              <BotBadge>APP</BotBadge>
            </Show>
          </UserName>
          <span class={css({ opacity: 0.6, fontSize: "0.85em" })}>
            {props.user.username}#{props.user.discriminator}
          </span>

          <Show when={props.user.status?.text}>
            <Divider />
            <Section>
              <SectionLabel>STATUS</SectionLabel>
              <SectionText>{props.user.status?.text}</SectionText>
            </Section>
          </Show>

          <Show when={cleanBio(query.data?.content)}>
            <Divider />
            <Section>
              <SectionLabel>ABOUT ME</SectionLabel>
              <BioText>
                <Markdown content={cleanBio(query.data?.content)} />
              </BioText>
            </Section>
          </Show>

          <Show when={parseSocials(query.data?.content).length > 0}>
            <Divider />
            <Section>
              <SectionLabel>SOCIALS</SectionLabel>
              <SocialRow>
                <For each={parseSocials(query.data?.content)}>
                  {(link) => (
                    <a href={link.url} target="_blank" rel="noopener noreferrer" class={socialLinkStyle}>
                      {link.icon} {link.platform}
                    </a>
                  )}
                </For>
              </SocialRow>
            </Section>
          </Show>

          <Divider />
          <Section>
            <SectionLabel>MEMBER SINCE</SectionLabel>
            <MemberRow>
              <MemberDate>
                <span class={css({ opacity: 0.5, fontSize: "0.75em" })}>Dreylo</span>
                <span class={css({ fontSize: "0.9em" })}>{new Date(props.user.createdAt).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" })}</span>
              </MemberDate>
            </MemberRow>
          </Section>
        </Body>

        <Show when={!props.user.self}>
          <MutualSection userId={props.user.id} viewerDreylo={dreylo()} />
        </Show>
      </ProfileWrapper>
    </Dialog>
  );
}

function MutualSection(props: { userId: string; viewerDreylo: any }) {
  const client = useClient();
  const [activeTab, setActiveTab] = createSignal<"friends" | "servers">("friends");

  const [targetProfile] = createResource(() => props.userId, async (id) => {
    try {
      const res = await fetch(`/profile-api/api/profile/${id}`);
      return await res.json();
    } catch { return { show_mutual_friends: true, show_mutual_servers: true }; }
  });

  const [mutual] = createResource(() => props.userId, async (id) => {
    try {
      const user = client().users.get(id);
      if (!user) return { users: [], servers: [] };
      return await user.fetchMutual();
    } catch { return { users: [], servers: [] }; }
  });

  const showFriends = () => targetProfile()?.show_mutual_friends !== false;
  const showServers = () => targetProfile()?.show_mutual_servers !== false;
  const mutualFriends = () => showFriends() ? (mutual()?.users ?? []).map(id => client().users.get(id)).filter(Boolean) : [];
  const mutualServers = () => showServers() ? (mutual()?.servers ?? []).map(id => client().servers.get(id)).filter(Boolean) : [];

  return (
    <div>
      <TabRow>
        <Tab active={activeTab() === "friends"} onClick={() => setActiveTab("friends")}>
          {showFriends() ? `${mutualFriends().length} gemeinsame Freunde` : "Freunde verborgen"}
        </Tab>
        <Tab active={activeTab() === "servers"} onClick={() => setActiveTab("servers")}>
          {showServers() ? `${mutualServers().length} gemeinsame Server` : "Server verborgen"}
        </Tab>
      </TabRow>

      <TabContent>
        <Show when={activeTab() === "friends"}>
          <Show when={mutualFriends().length > 0} fallback={
<EmptyTab>{showFriends() ? "Keine gemeinsamen Freunde" : "🔒 Dieser Nutzer hat seine Freunde verborgen"}</EmptyTab>
          }>
            <For each={mutualFriends()}>
              {(user) => (
                <MutualItem>
                  <Avatar src={user!.animatedAvatarURL} size={32} fallback={user!.username} />
                  <span class={css({ fontSize: "0.9em", fontWeight: 500 })}>{user!.displayName ?? user!.username}</span>
                </MutualItem>
              )}
            </For>
          </Show>
        </Show>

        <Show when={activeTab() === "servers"}>
          <Show when={mutualServers().length > 0} fallback={
<EmptyTab>{showServers() ? "Keine gemeinsamen Server" : "🔒 Dieser Nutzer hat seine Server verborgen"}</EmptyTab>
          }>
            <For each={mutualServers()}>
              {(server) => (
                <MutualItem>
                  <Avatar src={server!.animatedIconURL} size={32} fallback={server!.name} />
                  <span class={css({ fontSize: "0.9em", fontWeight: 500 })}>{server!.name}</span>
                </MutualItem>
              )}
            </For>
          </Show>
        </Show>
      </TabContent>
    </div>
  );
}

const TabRow = styled("div", {
  base: {
    display: "flex",
    borderTop: "1px solid var(--md-sys-color-outline-variant)",
    borderBottom: "1px solid var(--md-sys-color-outline-variant)",
  },
});

const Tab = styled("button", {
  base: {
    flex: 1,
    padding: "10px 0",
    background: "none",
    border: "none",
    borderBottom: "2px solid transparent",
    color: "var(--md-sys-color-on-surface-variant)",
    fontSize: "0.82em",
    fontWeight: 600,
    cursor: "pointer",
    transition: "all 0.15s",
    fontFamily: "inherit",
  },
  variants: {
    active: {
      true: {
        color: "var(--md-sys-color-primary)",
        borderBottomColor: "var(--md-sys-color-primary)",
      },
    },
  },
});

const TabContent = styled("div", {
  base: {
    padding: "8px 16px",
    display: "flex",
    flexDirection: "column",
    gap: "4px",
    maxHeight: "180px",
    overflowY: "auto",
  },
});

const MutualItem = styled("div", {
  base: {
    display: "flex",
    alignItems: "center",
    gap: "10px",
    padding: "6px 8px",
    borderRadius: "8px",
    cursor: "pointer",
    "&:hover": { background: "var(--md-sys-color-surface-container-highest)" },
  },
});

const EmptyTab = styled("div", {
  base: {
    padding: "16px 0",
    textAlign: "center",
    color: "var(--md-sys-color-on-surface-variant)",
    fontSize: "0.85em",
  },
});

const socialLinkStyle = css({
  display: "inline-flex",
  alignItems: "center",
  gap: "4px",
  padding: "4px 10px",
  borderRadius: "6px",
  background: "var(--md-sys-color-surface-container-highest)",
  color: "var(--md-sys-color-on-surface)",
  textDecoration: "none",
  fontSize: "0.85em",
  "&:hover": { opacity: 0.8 },
});

const ProfileWrapper = styled("div", {
  base: {
    borderRadius: "var(--borderRadius-xl)",
    overflow: "hidden",
    background: "var(--md-sys-color-surface-container-high)",
    color: "var(--md-sys-color-on-surface)",
  },
});

const Banner = styled("div", {
  base: {
    height: "140px",
    background: "linear-gradient(135deg, #5865F2 0%, #7B68EE 100%)",
    backgroundSize: "cover",
    backgroundPosition: "center",
  },
  variants: {
    isClickable: {
      true: { cursor: "pointer" },
    },
  },
});

const AvatarRow = styled("div", {
  base: {
    display: "flex",
    alignItems: "flex-end",
    justifyContent: "space-between",
    padding: "0 16px",
    marginTop: "-44px",
    marginBottom: "8px",
    position: "relative",
    zIndex: 1,
  },
});

const AvatarBorder = styled("div", {
  base: {
    borderRadius: "50%",
    border: "5px solid var(--md-sys-color-surface-container-high)",
    background: "var(--md-sys-color-surface-container-high)",
    lineHeight: 0,
    cursor: "pointer",
    zIndex: 2,
    position: "relative",
  },
});

const ActionButtons = styled("div", {
  base: {
    display: "flex",
    gap: "8px",
    alignItems: "center",
    paddingBottom: "4px",
  },
});

const Body = styled("div", {
  base: {
    padding: "0 16px 16px",
    display: "flex",
    flexDirection: "column",
    gap: "2px",
  },
});

const UserName = styled("div", {
  base: { display: "flex", alignItems: "center", gap: "8px" },
});

const BotBadge = styled("span", {
  base: {
    fontSize: "0.65em",
    background: "var(--md-sys-color-primary)",
    color: "var(--md-sys-color-on-primary)",
    borderRadius: "4px",
    padding: "1px 5px",
    fontWeight: 600,
  },
});

const Divider = styled("div", {
  base: {
    height: "1px",
    background: "var(--md-sys-color-outline-variant)",
    margin: "10px 0",
    opacity: 0.3,
  },
});

const Section = styled("div", {
  base: { display: "flex", flexDirection: "column", gap: "6px" },
});

const SectionLabel = styled("span", {
  base: { fontSize: "0.72em", fontWeight: 700, opacity: 0.6, letterSpacing: "0.05em" },
});

const SectionText = styled("span", {
  base: { fontSize: "0.9em", lineHeight: "1.4" },
});

const BioText = styled("div", {
  base: { fontSize: "0.9em", lineHeight: "1.5" },
});

const SocialRow = styled("div", {
  base: { display: "flex", flexWrap: "wrap", gap: "6px" },
});

const MemberRow = styled("div", {
  base: { display: "flex", gap: "16px", alignItems: "center" },
});

const MemberDate = styled("div", {
  base: { display: "flex", flexDirection: "column", gap: "2px" },
});
