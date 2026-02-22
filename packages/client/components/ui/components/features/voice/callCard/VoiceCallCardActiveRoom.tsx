import { Match, Show, Switch, createSignal } from "solid-js";
import {
  TrackLoop,
  TrackReference,
  VideoTrack,
  isTrackReference,
  useEnsureParticipant,
  useIsMuted,
  useIsSpeaking,
  useMaybeTrackRefContext,
  useTrackRefContext,
  useTracks,
} from "solid-livekit-components";

import { Track, VideoQuality } from "livekit-client";
import { css, cva } from "styled-system/css";
import { styled } from "styled-system/jsx";

import { UserContextMenu } from "@revolt/app";
import { useUser } from "@revolt/markdown/users";
import { InRoom } from "@revolt/rtc";
import { Avatar } from "@revolt/ui/components/design";
import { OverflowingText } from "@revolt/ui/components/utils";
import { Symbol } from "@revolt/ui/components/utils/Symbol";

import { VoiceStatefulUserIcons } from "../VoiceStatefulUserIcons";

import { VoiceCallCardActions } from "./VoiceCallCardActions";
import { VoiceCallCardStatus } from "./VoiceCallCardStatus";

// Global signal for focused screenshare - exported for layout
export const [focusedTrack, setFocusedTrack] = createSignal<TrackReference | null>(null);

export function VoiceCallCardActiveRoom() {
  return (
    <View>
      <Call>
        <InRoom>
          <Participants />
        </InRoom>
      </Call>
      <VoiceCallCardStatus />
      <VoiceCallCardActions size="sm" />
    </View>
  );
}

const View = styled("div", {
  base: {
    minHeight: 0,
    height: "100%",
    width: "100%",
    gap: "var(--gap-md)",
    padding: "var(--gap-md)",
    display: "flex",
    flexDirection: "column",
  },
});

const Call = styled("div", {
  base: {
    flexGrow: 1,
    minHeight: 0,
    overflowY: "auto",
    display: "flex",
    flexDirection: "column",
    gap: "var(--gap-md)",
  },
});

function Participants() {
  const tracks = useTracks(
    [
      { source: Track.Source.Camera, withPlaceholder: true },
      { source: Track.Source.ScreenShare, withPlaceholder: false },
    ],
    { onlySubscribed: false },
  );

  return (
    <div>
      {/* Focused screenshare - full width */}
      <Show when={focusedTrack()}>
        {(track) => <FocusedScreenshare track={track()} />}
      </Show>

      {/* Participant grid */}
      <Grid compact={!!focusedTrack()}>
        <TrackLoop tracks={tracks}>{() => <ParticipantTile />}</TrackLoop>
      </Grid>
    </div>
  );
}

const Grid = styled("div", {
  base: {
    display: "grid",
    gap: "var(--gap-md)",
    padding: "var(--gap-md)",
  },
  variants: {
    compact: {
      true: { gridTemplateColumns: "repeat(auto-fill, minmax(120px, 1fr))" },
      false: { gridTemplateColumns: "repeat(auto-fill, minmax(240px, 1fr))" },
    },
  },
  defaultVariants: { compact: false },
});

function ParticipantTile() {
  const track = useTrackRefContext();
  return (
    <Switch fallback={<UserTile />}>
      <Match when={track.source === Track.Source.ScreenShare}>
        <ScreenshareTile />
      </Match>
    </Switch>
  );
}

function UserTile() {
  const participant = useEnsureParticipant();
  const track = useMaybeTrackRefContext();
  const isMuted = useIsMuted({ participant, source: Track.Source.Microphone });
  const isSpeaking = useIsSpeaking(participant);
  const user = useUser(participant.identity);

  return (
    <div
      class={tile({ speaking: isSpeaking() })}
      use:floating={{
        userCard: { user: user().user!, member: user().member },
        contextMenu: () => (
          <UserContextMenu user={user().user!} member={user().member} inVoice />
        ),
      }}
    >
      <Switch
        fallback={
          <AvatarOnly>
            <Avatar src={user().avatar} fallback={user().username} size={48} interactive={false} />
          </AvatarOnly>
        }
      >
        <Match when={isTrackReference(track)}>
          <VideoTrack
            style={{ "grid-area": "1/1" }}
            trackRef={track as TrackReference}
            manageSubscription={true}
          />
        </Match>
      </Switch>
      <Overlay>
        <OverlayInner>
          <OverflowingText>{user().username}</OverflowingText>
          <VoiceStatefulUserIcons userId={participant.identity} muted={isMuted()} />
        </OverlayInner>
      </Overlay>
    </div>
  );
}

const AvatarOnly = styled("div", {
  base: { gridArea: "1/1", display: "grid", placeItems: "center" },
});

/**
 * Small screenshare tile in grid - click to focus
 */
function ScreenshareTile() {
  const participant = useEnsureParticipant();
  const track = useMaybeTrackRefContext();
  const user = useUser(participant.identity);
  const isFocused = () => focusedTrack()?.publication?.trackSid === (track as TrackReference)?.publication?.trackSid;

  return (
    <div
      class={tile() + " group"}
      style={{ cursor: "pointer", outline: isFocused() ? "3px solid var(--md-sys-color-primary)" : undefined }}
      onClick={() => {
        if (isFocused()) {
          setFocusedTrack(null);
        } else {
          setFocusedTrack(track as TrackReference);
        }
      }}
      title="Klicken zum Vergrößern"
    >
      <VideoTrack
        style={{ "grid-area": "1/1" }}
        trackRef={track as TrackReference}
        manageSubscription={true}
      />
      <Overlay showOnHover>
        <OverlayInner>
          <OverflowingText>{user().username} (Screen)</OverflowingText>
          <div class={css({ fontSize: "11px", color: "rgba(255,255,255,0.7)", marginLeft: "4px" })}>
            🔍 Klicken
          </div>
        </OverlayInner>
      </Overlay>
    </div>
  );
}

/**
 * Fullscreen/focused screenshare with quality controls
 */
function FocusedScreenshare(props: { track: TrackReference }) {
  const participant = useEnsureParticipant(props.track.participant);
  const user = useUser(participant.identity);
  const [quality, setQuality] = createSignal<"high" | "medium" | "low">("high");

  function changeQuality(q: "high" | "medium" | "low") {
    setQuality(q);
    const pub = props.track.publication;
    if (!pub) return;
    const map = {
      high: VideoQuality.HIGH,
      medium: VideoQuality.MEDIUM,
      low: VideoQuality.LOW,
    };
    try {
      (pub as any).setVideoQuality?.(map[q]);
    } catch {}
  }

  return (
    <div class={css({
      position: "relative",
      width: "100%",
      borderRadius: "12px",
      overflow: "hidden",
      background: "#000",
      marginBottom: "var(--gap-md)",
      aspectRatio: "16/9",
    })}>
      <VideoTrack
        style={{ width: "100%", height: "100%", "object-fit": "contain" }}
        trackRef={props.track}
        manageSubscription={true}
      />

      {/* Top bar: title + close */}
      <div class={css({
        position: "absolute", top: 0, left: 0, right: 0,
        padding: "8px 12px",
        background: "linear-gradient(to bottom, rgba(0,0,0,0.7), transparent)",
        display: "flex", alignItems: "center", justifyContent: "space-between",
      })}>
        <span class={css({ color: "white", fontWeight: 600, fontSize: "14px" })}>
          🖥️ {user().username}s Bildschirm
        </span>
        <button
          onClick={() => setFocusedTrack(null)}
          class={css({
            background: "rgba(255,255,255,0.15)", border: "none",
            borderRadius: "6px", color: "white", cursor: "pointer",
            padding: "4px 10px", fontSize: "13px",
            "&:hover": { background: "rgba(255,255,255,0.25)" },
          })}
        >
          ✕ Schließen
        </button>
      </div>

      {/* Bottom bar: quality controls */}
      <div class={css({
        position: "absolute", bottom: 0, left: 0, right: 0,
        padding: "8px 12px",
        background: "linear-gradient(to top, rgba(0,0,0,0.7), transparent)",
        display: "flex", alignItems: "center", gap: "8px",
        opacity: 0,
        "&:hover": { opacity: 1 },
        transition: "opacity 0.2s",
      })}>
        <span class={css({ color: "rgba(255,255,255,0.7)", fontSize: "12px" })}>Qualität:</span>
        {(["high", "medium", "low"] as const).map((q) => (
          <button
            onClick={() => changeQuality(q)}
            class={css({
              padding: "3px 10px", borderRadius: "5px", border: "1px solid",
              fontSize: "12px", cursor: "pointer",
              fontFamily: "inherit",
              background: quality() === q ? "var(--md-sys-color-primary)" : "rgba(255,255,255,0.1)",
              borderColor: quality() === q ? "var(--md-sys-color-primary)" : "rgba(255,255,255,0.2)",
              color: "white",
            })}
          >
            {{ high: "Hoch", medium: "Mittel", low: "Niedrig" }[q]}
          </button>
        ))}
      </div>
    </div>
  );
}

const tile = cva({
  base: {
    display: "grid",
    aspectRatio: "16/9",
    transition: ".3s ease all",
    borderRadius: "var(--borderRadius-lg)",
    color: "var(--md-sys-color-on-surface)",
    background: "#0002",
    overflow: "hidden",
    outlineWidth: "3px",
    outlineStyle: "solid",
    outlineOffset: "-3px",
    outlineColor: "transparent",
  },
  variants: {
    speaking: {
      true: { outlineColor: "var(--md-sys-color-primary)" },
    },
  },
});

const Overlay = styled("div", {
  base: {
    minWidth: 0, gridArea: "1/1",
    padding: "var(--gap-md) var(--gap-lg)",
    opacity: 1, display: "flex", alignItems: "end", flexDirection: "row",
    transition: "var(--transitions-fast) all",
    transitionTimingFunction: "ease",
  },
  variants: {
    showOnHover: {
      true: { opacity: 0, _groupHover: { opacity: 1 } },
      false: { opacity: 1 },
    },
  },
  defaultVariants: { showOnHover: false },
});

const OverlayInner = styled("div", {
  base: {
    minWidth: 0, display: "flex", alignItems: "center",
    flexDirection: "row", justifyContent: "space-between",
    _first: { flexGrow: 1 },
  },
});
