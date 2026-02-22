import { Show } from "solid-js";

import { ServerMember, User } from "stoat.js";
import { css } from "styled-system/css";
import { styled } from "styled-system/jsx";

import { Avatar, Ripple, UserStatus, typography } from "../../design";

export function ProfileBanner(props: {
  user: User;
  member?: ServerMember;
  bannerUrl?: string;
  onClick?: (e: MouseEvent) => void;
  onClickAvatar?: (e: MouseEvent) => void;
  width: 2 | 3;
}) {
  return (
    <BannerWrapper width={props.width}>
      <BannerImage
        style={{
          "background-image": props.bannerUrl
            ? `url('${props.bannerUrl}')`
            : undefined,
        }}
        isLink={typeof props.onClick !== "undefined"}
        onClick={props.onClick}
      >
        <Show when={typeof props.onClick !== "undefined"}>
          <Ripple />
        </Show>
      </BannerImage>

      <AvatarRow>
        <AvatarWrapper>
          <Avatar
            src={props.user.animatedAvatarURL}
            size={80}
            onClick={props.onClickAvatar}
            interactive={props.user.avatar && !!props.onClickAvatar}
            overlay={<UserStatus.Graphic status={props.user.presence} />}
          />
        </AvatarWrapper>
      </AvatarRow>

      <UserInfo>
        <span class={css({ fontWeight: 700, fontSize: "1.1em" })}>
          {props.member?.displayName ?? props.user.displayName ?? props.user.username}
        </span>
        <span class={css({ opacity: 0.6, fontSize: "0.85em" })}>
          {props.user.username}
          <span class={css({ fontWeight: 200 })}>#{props.user.discriminator}</span>
          <Show when={props.user.bot}>
            <span class={css({
              fontSize: "0.75em",
              background: "var(--md-sys-color-primary)",
              color: "var(--md-sys-color-on-primary)",
              borderRadius: "4px",
              padding: "1px 5px",
              fontWeight: 600,
              marginInlineStart: "6px",
              verticalAlign: "middle"
            })}>
              APP
            </span>
          </Show>
        </span>
      </UserInfo>
    </BannerWrapper>
  );
}

const BannerWrapper = styled("div", {
  base: {
    display: "flex",
    flexDirection: "column",
    borderRadius: "var(--borderRadius-xl)",
    overflow: "hidden",
    background: "var(--md-sys-color-surface-container)",
  },
  variants: {
    width: {
      3: { gridColumn: "1 / 4" },
      2: { gridColumn: "1 / 3" },
    },
  },
});

const BannerImage = styled("div", {
  base: {
    position: "relative",
    height: "120px",
    background: "linear-gradient(135deg, #5865F2 0%, #7B68EE 50%, #9B59B6 100%)",
    backgroundSize: "cover",
    backgroundPosition: "center",
  },
  variants: {
    isLink: {
      true: { cursor: "pointer" },
    },
  },
});

const AvatarRow = styled("div", {
  base: {
    padding: "0 16px",
    marginTop: "-40px",
    display: "flex",
    alignItems: "flex-end",
    "& > *": {
      borderRadius: "50%",
      border: "4px solid var(--md-sys-color-surface-container)",
      background: "var(--md-sys-color-surface-container)",
    },
  },
});

const AvatarWrapper = styled("div", {
  base: {
    borderRadius: "50%",
  },
});

const UserInfo = styled("div", {
  base: {
    padding: "8px 16px 16px",
    display: "flex",
    flexDirection: "column",
    gap: "2px",
    color: "var(--md-sys-color-on-surface)",
  },
});
