import { For, JSX, Show } from "solid-js";
import { useQuery } from "@tanstack/solid-query";
import { css, cva } from "styled-system/css";
import { styled } from "styled-system/jsx";
import { useModals } from "@revolt/modal";
import { Avatar, UserStatus, IconButton, Button } from "../design";
import { useNavigate } from "@solidjs/router";
import MdEdit from "@material-design-icons/svg/filled/edit.svg?component-solid";
import MdMoreVert from "@material-design-icons/svg/filled/more_vert.svg?component-solid";
import MdCancel from "@material-design-icons/svg/filled/cancel.svg?component-solid";
import { UserContextMenu } from "@revolt/app";
import { iconSize } from "../utils";
import { dismissFloatingElements } from "../floating";
import { useDreyloProfile, getBannerStyle, getAvatarRingStyle } from "../features/profiles/useDreyloProfile";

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


export function UserCard(
  props: JSX.Directives["floating"]["userCard"] & object & { onClose: () => void },
) {
  const { openModal } = useModals();
  const navigate = useNavigate();

  const query = useQuery(() => ({
    queryKey: ["profile", props.user.id],
    queryFn: () => props.user.fetchProfile(),
  }));

  const dreylo = useDreyloProfile(() => props.user.id);

  function openFull() {
    openModal({ type: "user_profile", user: props.user });
    props.onClose();
  }
  function openDm() {
    props.user.openDM().then((channel: any) => navigate(channel.url));
    props.onClose();
  }
  function openEdit() {
    if (props.member) openModal({ type: "server_identity", member: props.member });
    else openModal({ type: "settings", config: "user" });
    dismissFloatingElements();
  }

  return (
    <Card
      onMouseDown={(e: MouseEvent) => { e.preventDefault(); e.stopImmediatePropagation(); }}
      use:invisibleScrollable={{}}
    >
      <BannerSection>
        <Banner
          style={{ background: query.data?.animatedBannerURL ? undefined : getBannerStyle(dreylo(), false), "background-image": query.data?.animatedBannerURL ? `url('${query.data.animatedBannerURL}')` : undefined }}
          onClick={openFull}
        />
        <AvatarOverlap>
          <AvatarBorder style={getAvatarRingStyle(dreylo(), "var(--md-sys-color-surface-container-high)")}>
            <Avatar
              src={props.user.animatedAvatarURL}
              size={72}
              overlay={<UserStatus.Graphic status={props.user.presence} />}
              onClick={openFull}
              interactive
            />
          </AvatarBorder>
          <ActionButtons>
            <Show when={props.user.relationship === "Friend"}>
              <Button size="sm" onPress={openDm}>Message</Button>
            </Show>
            <Show when={props.user.relationship === "None" && !props.user.bot}>
              <Button size="sm" onPress={() => props.user.addFriend()}>Add Friend</Button>
            </Show>
            <Show when={props.user.relationship === "Incoming"}>
              <Button size="sm" onPress={() => props.user.addFriend()}>Accept</Button>
              <IconButton onPress={() => props.user.removeFriend()}><MdCancel /></IconButton>
            </Show>
            <Show when={props.user.relationship === "Outgoing"}>
              <Button size="sm" onPress={() => props.user.removeFriend()}>Cancel</Button>
            </Show>
            <Show when={props.user.self}>
              <IconButton onPress={openEdit}><MdEdit {...iconSize(16)} /></IconButton>
            </Show>
            <IconButton use:floating={{ contextMenu: () => <UserContextMenu user={props.user} member={props.member} />, contextMenuHandler: "click" }}>
              <MdMoreVert />
            </IconButton>
          </ActionButtons>
        </AvatarOverlap>
      </BannerSection>

      <Body>
        <UserName>
          <span class={css({ fontWeight: 700, fontSize: "1.1em" })}>
            {props.member?.displayName ?? props.user.displayName ?? props.user.username}
          </span>
          <Show when={props.user.bot}><BotBadge>APP</BotBadge></Show>
        </UserName>
        <span class={css({ opacity: 0.6, fontSize: "0.8em" })}>{props.user.username}#{props.user.discriminator}</span>

        <Show when={props.user.status?.text}>
          <Divider />
          <Section><SectionLabel>STATUS</SectionLabel><SectionText>{props.user.status?.text}</SectionText></Section>
        </Show>
        <Show when={cleanBio(query.data?.content)}>
          <Divider />
          <Section><SectionLabel>ABOUT ME</SectionLabel><SectionText>{cleanBio(query.data?.content)}</SectionText></Section>
        </Show>
        <Show when={parseSocials(query.data?.content).length > 0}>
          <Divider />
          <Section>
            <SectionLabel>SOCIALS</SectionLabel>
            <SocialRow>
              <For each={parseSocials(query.data?.content)}>
                {(link) => <a href={link.url} target="_blank" rel="noopener noreferrer" class={socialLinkStyle}>{link.icon} {link.platform}</a>}
              </For>
            </SocialRow>
          </Section>
        </Show>
        <Show when={props.member?.roles.length}>
          <Divider />
          <Section>
            <SectionLabel>ROLES</SectionLabel>
            <RolesRow>
              <For each={props.member!.orderedRoles.toReversed().slice(0, 5)}>
                {(role) => <RolePill><RoleDot style={{ background: role.colour ?? "var(--md-sys-color-outline-variant)" }} />{role.name}</RolePill>}
              </For>
            </RolesRow>
          </Section>
        </Show>
        <Divider />
        <Section>
          <SectionLabel>MEMBER SINCE</SectionLabel>
          <MemberRow>
            <MemberDate>
              <span class={css({ opacity: 0.5, fontSize: "0.72em" })}>Dreylo</span>
              <span class={css({ fontSize: "0.82em" })}>{new Date(props.user.createdAt).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" })}</span>
            </MemberDate>
            <Show when={props.member}>
              <span class={css({ opacity: 0.3 })}>•</span>
              <MemberDate>
                <span class={css({ opacity: 0.5, fontSize: "0.72em" })}>{props.member!.server!.name}</span>
                <span class={css({ fontSize: "0.82em" })}>{new Date(props.member!.joinedAt).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" })}</span>
              </MemberDate>
            </Show>
          </MemberRow>
        </Section>
      </Body>
    </Card>
  );
}

const socialLinkStyle = css({ display: "inline-flex", alignItems: "center", gap: "4px", padding: "3px 8px", borderRadius: "6px", background: "var(--md-sys-color-surface-container-highest)", color: "var(--md-sys-color-on-surface)", textDecoration: "none", fontSize: "0.8em", "&:hover": { opacity: 0.8 } });
const Card = styled("div", { base: { width: "300px", borderRadius: "var(--borderRadius-xl)", overflow: "hidden", background: "var(--md-sys-color-surface-container-high)", boxShadow: "0 8px 24px rgba(0,0,0,0.4)", color: "var(--md-sys-color-on-surface)" } });
const BannerSection = styled("div", { base: { position: "relative" } });
const Banner = styled("div", { base: { height: "100px", backgroundSize: "cover", backgroundPosition: "center", cursor: "pointer" } });
const AvatarOverlap = styled("div", { base: { position: "relative", zIndex: 1, display: "flex", alignItems: "flex-end", justifyContent: "space-between", padding: "0 12px", marginTop: "-36px" } });
const AvatarBorder = styled("div", { base: { borderRadius: "50%", background: "var(--md-sys-color-surface-container-high)", lineHeight: 0, zIndex: 2, position: "relative" } });
const ActionButtons = styled("div", { base: { display: "flex", gap: "6px", alignItems: "center", paddingBottom: "4px" } });
const Body = styled("div", { base: { padding: "8px 12px 12px", display: "flex", flexDirection: "column", gap: "2px" } });
const UserName = styled("div", { base: { display: "flex", alignItems: "center", gap: "6px" } });
const BotBadge = styled("span", { base: { fontSize: "0.65em", background: "var(--md-sys-color-primary)", color: "var(--md-sys-color-on-primary)", borderRadius: "4px", padding: "1px 5px", fontWeight: 600 } });
const Divider = styled("div", { base: { height: "1px", background: "var(--md-sys-color-outline-variant)", margin: "8px 0", opacity: 0.3 } });
const Section = styled("div", { base: { display: "flex", flexDirection: "column", gap: "4px" } });
const SectionLabel = styled("span", { base: { fontSize: "0.7em", fontWeight: 700, opacity: 0.6, letterSpacing: "0.05em" } });
const SectionText = styled("span", { base: { fontSize: "0.85em", lineHeight: "1.4" } });
const RolesRow = styled("div", { base: { display: "flex", flexWrap: "wrap", gap: "4px" } });
const RolePill = styled("div", { base: { display: "flex", alignItems: "center", gap: "4px", padding: "2px 8px", borderRadius: "4px", background: "var(--md-sys-color-surface-container-highest)", fontSize: "0.8em" } });
const RoleDot = styled("div", { base: { width: "8px", height: "8px", borderRadius: "50%", flexShrink: 0 } });
const MemberRow = styled("div", { base: { display: "flex", gap: "8px", alignItems: "center" } });
const MemberDate = styled("div", { base: { display: "flex", flexDirection: "column", gap: "1px" } });
const SocialRow = styled("div", { base: { display: "flex", flexWrap: "wrap", gap: "4px" } });
