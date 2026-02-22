import { createSignal, createEffect, For, Show } from "solid-js";
import { useClient } from "@revolt/client";
import { Column, Row, Text } from "@revolt/ui";
import { styled } from "styled-system/jsx";
import { css } from "styled-system/css";

const PROFILE_API = "/profile-api/api/profile";

interface DreyloProfile {
  ring_type: "none" | "solid" | "gradient" | "animated";
  ring_color: string;
  ring_gradient: string[];
  banner_color: string;
  banner_gradient: string[];
}

const RING_TYPES = [
  { value: "none", label: "None" },
  { value: "solid", label: "Solid" },
  { value: "gradient", label: "Gradient" },
  { value: "animated", label: "Animated" },
] as const;

const PRESET_COLORS = [
  "#5865F2", "#7B68EE", "#9B59B6", "#E91E63",
  "#F44336", "#FF9800", "#4CAF50", "#00BCD4",
  "#ffffff", "#000000", "#FFD700", "#FF6B6B",
];

export function ProfileCustomizer() {
  const client = useClient();

  const [profile, setProfile] = createSignal<DreyloProfile>({
    ring_type: "none",
    ring_color: "#5865F2",
    ring_gradient: ["#5865F2", "#7B68EE"],
    banner_color: "#5865F2",
    banner_gradient: ["#5865F2", "#7B68EE"],
  });
  const [saving, setSaving] = createSignal(false);
  const [saved, setSaved] = createSignal(false);

  const userId = () => client().user?.id;

  // Load profile on mount
  createEffect(() => {
    const id = userId();
    if (!id) return;
    fetch(`${PROFILE_API}/${id}`)
      .then(r => r.json())
      .then(data => setProfile(data))
      .catch(console.error);
  });

  async function save() {
    const [authHeader, authHeaderValue] = client().authenticationHeader;
    
    setSaving(true);
    try {
      await fetch(`${PROFILE_API}/me`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          [authHeader]: authHeaderValue,
        },
        body: JSON.stringify(profile()),
      });
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    } catch (e) {
      console.error(e);
    } finally {
      setSaving(false);
    }
  }

  function update(key: keyof DreyloProfile, value: any) {
    setProfile(p => ({ ...p, [key]: value }));
  }

  return (
    <Column gap="lg">
      <Text class="title" size="large">Profile Customization</Text>

      {/* Avatar Ring */}
      <Section>
        <Text class="label">Avatar Ring</Text>

        {/* Ring type selector */}
        <RingTypeRow>
          <For each={RING_TYPES}>
            {(type) => (
              <RingTypeBtn
                active={profile().ring_type === type.value}
                onClick={() => update("ring_type", type.value)}
              >
                {type.label}
              </RingTypeBtn>
            )}
          </For>
        </RingTypeRow>

        {/* Preview */}
        <Show when={profile().ring_type !== "none"}>
          <PreviewArea>
            <AvatarRingPreview
              ringType={profile().ring_type}
              color={profile().ring_color}
              gradient={profile().ring_gradient}
            />
            <Text size="small">Preview</Text>
          </PreviewArea>
        </Show>

        {/* Color picker for solid */}
        <Show when={profile().ring_type === "solid"}>
          <Text class="label">Ring Color</Text>
          <ColorGrid>
            <For each={PRESET_COLORS}>
              {(color) => (
                <ColorSwatch
                  style={{ background: color }}
                  active={profile().ring_color === color}
                  onClick={() => update("ring_color", color)}
                />
              )}
            </For>
          </ColorGrid>
          <input
            type="color"
            value={profile().ring_color}
            class={colorInputStyle}
            onInput={(e) => update("ring_color", e.currentTarget.value)}
          />
        </Show>

        {/* Gradient picker */}
        <Show when={profile().ring_type === "gradient" || profile().ring_type === "animated"}>
          <Text class="label">Gradient Start</Text>
          <ColorGrid>
            <For each={PRESET_COLORS}>
              {(color) => (
                <ColorSwatch
                  style={{ background: color }}
                  active={profile().ring_gradient[0] === color}
                  onClick={() => update("ring_gradient", [color, profile().ring_gradient[1]])}
                />
              )}
            </For>
          </ColorGrid>
          <input
            type="color"
            value={profile().ring_gradient[0]}
            class={colorInputStyle}
            onInput={(e) => update("ring_gradient", [e.currentTarget.value, profile().ring_gradient[1]])}
          />

          <Text class="label">Gradient End</Text>
          <ColorGrid>
            <For each={PRESET_COLORS}>
              {(color) => (
                <ColorSwatch
                  style={{ background: color }}
                  active={profile().ring_gradient[1] === color}
                  onClick={() => update("ring_gradient", [profile().ring_gradient[0], color])}
                />
              )}
            </For>
          </ColorGrid>
          <input
            type="color"
            value={profile().ring_gradient[1]}
            class={colorInputStyle}
            onInput={(e) => update("ring_gradient", [profile().ring_gradient[0], e.currentTarget.value])}
          />
        </Show>
      </Section>

      {/* Banner Color */}
      <Section>
        <Text class="label">Banner Color (when no image set)</Text>
        <ColorGrid>
          <For each={PRESET_COLORS}>
            {(color) => (
              <ColorSwatch
                style={{ background: color }}
                active={profile().banner_color === color}
                onClick={() => update("banner_color", color)}
              />
            )}
          </For>
        </ColorGrid>
        <input
          type="color"
          value={profile().banner_color}
          class={colorInputStyle}
          onInput={(e) => update("banner_color", e.currentTarget.value)}
        />

        <Text class="label">Banner Gradient End</Text>
        <ColorGrid>
          <For each={PRESET_COLORS}>
            {(color) => (
              <ColorSwatch
                style={{ background: color }}
                active={profile().banner_gradient[1] === color}
                onClick={() => update("banner_gradient", [profile().banner_color, color])}
              />
            )}
          </For>
        </ColorGrid>

        {/* Banner preview */}
        <BannerPreview
          style={{
            background: `linear-gradient(135deg, ${profile().banner_color} 0%, ${profile().banner_gradient[1] ?? profile().banner_color} 100%)`,
          }}
        />
      </Section>

      {/* Save button */}
      <SaveBtn onClick={save} disabled={saving()}>
        {saving() ? "Saving..." : saved() ? "✓ Saved!" : "Save Changes"}
      </SaveBtn>
    </Column>
  );
}

function AvatarRingPreview(props: { ringType: string; color: string; gradient: string[] }) {
  const ringStyle = () => {
    if (props.ringType === "solid") {
      return { border: `3px solid ${props.color}` };
    }
    if (props.ringType === "gradient" || props.ringType === "animated") {
      return {
        border: "3px solid transparent",
        "background-clip": "padding-box",
        "box-shadow": `0 0 0 3px transparent`,
        outline: `3px solid transparent`,
        background: `linear-gradient(white, white) padding-box, linear-gradient(135deg, ${props.gradient[0]}, ${props.gradient[1]}) border-box`,
        border: "3px solid transparent",
      };
    }
    return {};
  };

  return (
    <div
      class={css({
        width: "64px",
        height: "64px",
        borderRadius: "50%",
        background: "var(--md-sys-color-surface-container)",
      })}
      style={ringStyle()}
    />
  );
}

const colorInputStyle = css({
  width: "48px",
  height: "32px",
  borderRadius: "6px",
  border: "none",
  cursor: "pointer",
  background: "none",
  padding: 0,
});

const Section = styled("div", {
  base: {
    display: "flex",
    flexDirection: "column",
    gap: "8px",
    padding: "12px",
    borderRadius: "8px",
    background: "var(--md-sys-color-surface-container)",
  },
});

const RingTypeRow = styled("div", {
  base: { display: "flex", gap: "8px", flexWrap: "wrap" },
});

const RingTypeBtn = styled("button", {
  base: {
    padding: "6px 14px",
    borderRadius: "6px",
    border: "2px solid var(--md-sys-color-outline-variant)",
    background: "transparent",
    color: "var(--md-sys-color-on-surface)",
    cursor: "pointer",
    fontWeight: 500,
    "&:hover": { opacity: 0.8 },
  },
  variants: {
    active: {
      true: {
        background: "var(--md-sys-color-primary)",
        color: "var(--md-sys-color-on-primary)",
        border: "2px solid transparent",
      },
    },
  },
});

const ColorGrid = styled("div", {
  base: {
    display: "flex",
    flexWrap: "wrap",
    gap: "8px",
  },
});

const ColorSwatch = styled("div", {
  base: {
    width: "28px",
    height: "28px",
    borderRadius: "50%",
    cursor: "pointer",
    border: "2px solid transparent",
    transition: "transform 0.1s",
    "&:hover": { transform: "scale(1.15)" },
  },
  variants: {
    active: {
      true: {
        border: "2px solid var(--md-sys-color-on-surface)",
        transform: "scale(1.15)",
      },
    },
  },
});

const PreviewArea = styled("div", {
  base: {
    display: "flex",
    alignItems: "center",
    gap: "12px",
    padding: "8px",
  },
});

const BannerPreview = styled("div", {
  base: {
    height: "60px",
    borderRadius: "8px",
    marginTop: "4px",
  },
});

const SaveBtn = styled("button", {
  base: {
    padding: "10px 24px",
    borderRadius: "8px",
    background: "var(--md-sys-color-primary)",
    color: "var(--md-sys-color-on-primary)",
    border: "none",
    cursor: "pointer",
    fontWeight: 600,
    fontSize: "0.95em",
    alignSelf: "flex-start",
    "&:hover": { opacity: 0.9 },
    "&:disabled": { opacity: 0.5, cursor: "not-allowed" },
  },
});
