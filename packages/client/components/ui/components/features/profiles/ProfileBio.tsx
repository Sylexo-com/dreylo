import { For, Show } from "solid-js";

import { styled } from "styled-system/jsx";
import { css } from "styled-system/css";

import { Markdown } from "@revolt/markdown";

import { Ripple, Text, typography } from "../../design";

import { ProfileCard } from "./ProfileCard";

interface SocialLink {
  platform: string;
  url: string;
  icon: string;
}

function parseSocialLinks(content?: string): SocialLink[] {
  if (!content) return [];
  const links: SocialLink[] = [];

  const patterns: { regex: RegExp; platform: string; icon: string; base: string }[] = [
    { regex: /(?:instagram\.com\/|instagram:\s*)([A-Za-z0-9_.]+)/i, platform: "Instagram", icon: "📷", base: "https://instagram.com/" },
    { regex: /(?:twitter\.com\/|x\.com\/|twitter:\s*|x:\s*)([A-Za-z0-9_]+)/i, platform: "X / Twitter", icon: "🐦", base: "https://x.com/" },
    { regex: /(?:facebook\.com\/|facebook:\s*)([A-Za-z0-9_.]+)/i, platform: "Facebook", icon: "📘", base: "https://facebook.com/" },
    { regex: /(?:youtube\.com\/(?:@|c\/|user\/)|youtube:\s*)([A-Za-z0-9_-]+)/i, platform: "YouTube", icon: "▶️", base: "https://youtube.com/@" },
    { regex: /(?:tiktok\.com\/@|tiktok:\s*)([A-Za-z0-9_.]+)/i, platform: "TikTok", icon: "🎵", base: "https://tiktok.com/@" },
    { regex: /(?:twitch\.tv\/|twitch:\s*)([A-Za-z0-9_]+)/i, platform: "Twitch", icon: "🎮", base: "https://twitch.tv/" },
    { regex: /(?:github\.com\/|github:\s*)([A-Za-z0-9_-]+)/i, platform: "GitHub", icon: "💻", base: "https://github.com/" },
    { regex: /(?:steam:\s*)([A-Za-z0-9_-]+)/i, platform: "Steam", icon: "🕹️", base: "https://steamcommunity.com/id/" },
  ];

  for (const p of patterns) {
    const match = content.match(p.regex);
    if (match) {
      links.push({ platform: p.platform, url: p.base + match[1], icon: p.icon });
    }
  }

  return links;
}

function stripSocialLinks(content?: string): string {
  if (!content) return "";
  return content
    .replace(/(?:instagram|twitter|x|facebook|youtube|tiktok|twitch|github|steam):\s*[A-Za-z0-9_.@-]+/gi, "")
    .trim();
}

interface Props {
  full?: boolean;
  content?: string;
  onClick?: () => void;
}

const linkStyle = css({
  display: "inline-flex",
  alignItems: "center",
  gap: "6px",
  padding: "6px 12px",
  borderRadius: "8px",
  background: "var(--md-sys-color-surface-container-high)",
  color: "var(--md-sys-color-on-surface)",
  textDecoration: "none",
  fontSize: "0.85em",
  fontWeight: 500,
  "&:hover": { opacity: 0.8 },
});

export function ProfileBio(props: Props) {
  const socialLinks = () => parseSocialLinks(props.content);
  const cleanContent = () => stripSocialLinks(props.content);

  return (
    <Show when={props.content}>
      <>
        <Show when={cleanContent()}>
          <ProfileCard
            onClick={props.onClick}
            isLink={typeof props.onClick !== "undefined"}
            width={props.full ? 3 : 2}
            constraint={props.full ? undefined : "half"}
          >
            <Show when={props.onClick}>
              <Ripple />
            </Show>
            <Text class="title" size="large">Bio</Text>
            <Bio><Markdown content={cleanContent()} /></Bio>
          </ProfileCard>
        </Show>

        <Show when={socialLinks().length > 0}>
          <ProfileCard width={props.full ? 3 : 2}>
            <Text class="title" size="large">Socials</Text>
            <SocialRow>
              <For each={socialLinks()}>
                {(link) => (
                  <a href={link.url} target="_blank" rel="noopener noreferrer" class={linkStyle}>
                    <span>{link.icon}</span>
                    <span>{link.platform}</span>
                  </a>
                )}
              </For>
            </SocialRow>
          </ProfileCard>
        </Show>
      </>
    </Show>
  );
}

const Bio = styled("span", {
  base: {
    ...typography.raw({ class: "_messages" }),
    userSelect: "text",
  },
});

const SocialRow = styled("div", {
  base: {
    display: "flex",
    flexWrap: "wrap",
    gap: "8px",
  },
});
