import { createSignal, createEffect, For, Show } from "solid-js";
import { useClient } from "@revolt/client";
import { useState } from "@revolt/state";
import { createOwnProfileResource } from "@revolt/client/resources";
import { useModals } from "@revolt/modal";
import { Avatar, CategoryButton, iconSize } from "@revolt/ui";
import { styled } from "styled-system/jsx";
import { css } from "styled-system/css";
import MdGroups from "@material-design-icons/svg/outlined/groups.svg?component-solid";
import { UserSummary } from "../account/index";
import { UserProfileEditor } from "./UserProfileEditor";

const PROFILE_API = "/profile-api/api/profile";

const PRESET_COLORS = [
  "#5865F2","#7B68EE","#9B59B6","#E91E63",
  "#F44336","#FF9800","#4CAF50","#00BCD4",
  "#ffffff","#000000","#FFD700","#FF6B6B",
];

interface DreyloProfile {
  ring_type: "none" | "solid" | "gradient" | "animated";
  ring_color: string;
  ring_gradient: string[];
  banner_color: string;
  banner_gradient: string[];
  show_mutual_friends?: boolean;
  show_mutual_servers?: boolean;
  developer_mode?: boolean;
}

export function EditProfile() {
  const client = useClient();
  const { openModal } = useModals();
  const profile = createOwnProfileResource();
  const state = useState();
  const [tab, setTab] = createSignal<"profile" | "customization" | "privacy">("profile");

  const [dp, setDp] = createSignal<DreyloProfile>({
    ring_type: "none",
    ring_color: "#5865F2",
    ring_gradient: ["#5865F2", "#7B68EE"],
    banner_color: "#5865F2",
    banner_gradient: ["#5865F2", "#7B68EE"],
    show_mutual_friends: true,
    show_mutual_servers: true,
    developer_mode: false,
  });
  const [saving, setSaving] = createSignal(false);
  const [saved, setSaved] = createSignal(false);

  createEffect(() => {
    const id = client().user?.id;
    if (!id) return;
    fetch(`${PROFILE_API}/${id}`).then(r => r.json()).then(data => {
      // Merge mit Defaults damit fehlende Felder nicht undefined werden
      setDp(prev => ({
        ...prev,
        ...data,
        show_mutual_friends: data.show_mutual_friends ?? true,
        show_mutual_servers: data.show_mutual_servers ?? true,
        developer_mode: data.developer_mode ?? false,
      }));
      state.settings.setValue("advanced:copy_id", data.developer_mode ?? false);
    }).catch(console.error);
  });

  function upd(key: keyof DreyloProfile, value: any) {
    setDp(p => ({ ...p, [key]: value }));
  }

  async function saveProfile() {
    const [h, v] = client().authenticationHeader;
    setSaving(true);
    try {
      await fetch(`${PROFILE_API}/me`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json", [h]: v },
        body: JSON.stringify(dp()),
      });
      state.settings.setValue("advanced:copy_id", dp().developer_mode ?? false);
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    } finally {
      setSaving(false);
    }
  }

  return (
    <Wrapper>
      <UserSummary user={client().user!} bannerUrl={profile.data?.animatedBannerURL} />

      <TabBar>
        <TabBtn active={tab() === "profile"} onClick={() => setTab("profile")}>Profil</TabBtn>
        <TabBtn active={tab() === "customization"} onClick={() => setTab("customization")}>Aussehen</TabBtn>
        <TabBtn active={tab() === "privacy"} onClick={() => setTab("privacy")}>Privatsphäre</TabBtn>
      </TabBar>

      {/* ── PROFIL ── */}
      <Show when={tab() === "profile"}>
        <Card>
          <CardTitle>Server-Identitäten</CardTitle>
          <CategoryButton.Group>
            <CategoryButton.Collapse
              icon={<MdGroups {...iconSize(22)} />}
              title="Server Identities"
              description="Change your profile per-server"
              scrollable
            >
              <For each={client().servers.toList()}>
                {(server) => (
                  <CategoryButton
                    icon={<Avatar src={server.animatedIconURL} size={24} fallback={server.name} />}
                    onClick={() => openModal({ type: "server_identity", member: server.member! })}
                  >
                    {server.name}
                  </CategoryButton>
                )}
              </For>
            </CategoryButton.Collapse>
          </CategoryButton.Group>
        </Card>

        <Card>
          <CardTitle>Globales Profil</CardTitle>
          <UserProfileEditor user={client().user!} />
        </Card>
      </Show>

      {/* ── AUSSEHEN ── */}
      <Show when={tab() === "customization"}>
        <Card>
          <CardTitle>Avatar-Ring</CardTitle>
          <TwoCol>
            <div>
              <Label>Stil</Label>
              <BtnRow>
                {(["none","solid","gradient","animated"] as const).map(t => (
                  <PillBtn active={dp().ring_type === t} onClick={() => upd("ring_type", t)}>
                    {{ none:"Keiner", solid:"Einfarbig", gradient:"Verlauf", animated:"Animiert" }[t]}
                  </PillBtn>
                ))}
              </BtnRow>

              <Show when={dp().ring_type === "solid"}>
                <Label>Farbe</Label>
                <ColorRow colors={PRESET_COLORS} selected={dp().ring_color} onSelect={c => upd("ring_color", c)} />
                <input type="color" value={dp().ring_color} class={colorInput} onInput={e => upd("ring_color", e.currentTarget.value)} />
              </Show>

              <Show when={dp().ring_type === "gradient" || dp().ring_type === "animated"}>
                <Label>Farbe 1</Label>
                <ColorRow colors={PRESET_COLORS} selected={dp().ring_gradient[0]} onSelect={c => upd("ring_gradient", [c, dp().ring_gradient[1]])} />
                <input type="color" value={dp().ring_gradient[0]} class={colorInput} onInput={e => upd("ring_gradient", [e.currentTarget.value, dp().ring_gradient[1]])} />
                <Label>Farbe 2</Label>
                <ColorRow colors={PRESET_COLORS} selected={dp().ring_gradient[1]} onSelect={c => upd("ring_gradient", [dp().ring_gradient[0], c])} />
                <input type="color" value={dp().ring_gradient[1]} class={colorInput} onInput={e => upd("ring_gradient", [dp().ring_gradient[0], e.currentTarget.value])} />
              </Show>
            </div>

            <Show when={dp().ring_type !== "none"}>
              <PreviewBox>
                <div style={{
                  width: "72px", height: "72px", "border-radius": "50%",
                  background: "var(--md-sys-color-surface-container-highest)",
                  ...(dp().ring_type === "solid"
                    ? { border: `4px solid ${dp().ring_color}` }
                    : { border: "4px solid transparent",
                        "background-image": `linear-gradient(var(--md-sys-color-surface-container-highest), var(--md-sys-color-surface-container-highest)), linear-gradient(135deg, ${dp().ring_gradient[0]}, ${dp().ring_gradient[1]})`,
                        "background-origin": "border-box",
                        "background-clip": "padding-box, border-box",
                      })
                }} />
                <SmallLabel>Vorschau</SmallLabel>
              </PreviewBox>
            </Show>
          </TwoCol>
        </Card>

        <Card>
          <CardTitle>Banner-Farbe</CardTitle>
          <SmallLabel>Wird angezeigt wenn kein Banner-Bild gesetzt ist</SmallLabel>
          <TwoCol>
            <div>
              <Label>Startfarbe</Label>
              <ColorRow colors={PRESET_COLORS} selected={dp().banner_color} onSelect={c => upd("banner_color", c)} />
              <input type="color" value={dp().banner_color} class={colorInput} onInput={e => upd("banner_color", e.currentTarget.value)} />
              <Label>Endfarbe</Label>
              <ColorRow colors={PRESET_COLORS} selected={dp().banner_gradient[1]} onSelect={c => upd("banner_gradient", [dp().banner_color, c])} />
              <input type="color" value={dp().banner_gradient[1]} class={colorInput} onInput={e => upd("banner_gradient", [dp().banner_color, e.currentTarget.value])} />
            </div>
            <BannerPrev style={{ background: `linear-gradient(135deg, ${dp().banner_color}, ${dp().banner_gradient[1]})` }} />
          </TwoCol>
        </Card>

        <SaveBtn onClick={saveProfile} disabled={saving()}>
          {saving() ? "Speichert…" : saved() ? "✓ Gespeichert!" : "Speichern"}
        </SaveBtn>
      </Show>

      {/* ── PRIVATSPHÄRE ── */}
      <Show when={tab() === "privacy"}>
        <Card>
          <CardTitle>Gemeinsame Kontakte</CardTitle>
          <SmallLabel>Steuere was andere Nutzer in deinem Profil sehen können.</SmallLabel>

          <ToggleRow>
            <div>
              <Label style={{ margin: 0 }}>Gemeinsame Freunde anzeigen</Label>
              <SmallLabel>Andere können sehen welche Freunde ihr teilt</SmallLabel>
            </div>
            <Toggle checked={dp().show_mutual_friends !== false} onChange={v => upd("show_mutual_friends", v)} />
          </ToggleRow>

          <Divider />

          <ToggleRow>
            <div>
              <Label style={{ margin: 0 }}>Gemeinsame Server anzeigen</Label>
              <SmallLabel>Andere können sehen welche Server ihr teilt</SmallLabel>
            </div>
            <Toggle checked={dp().show_mutual_servers !== false} onChange={v => upd("show_mutual_servers", v)} />
          </ToggleRow>

          <Divider />

          <ToggleRow>
            <div>
              <Label style={{ margin: 0 }}>🛠️ Developer Mode</Label>
              <SmallLabel>Zeigt "Copy ID" in Rechtsklick-Menus für Server, Channel, User und Nachrichten</SmallLabel>
            </div>
            <Toggle checked={dp().developer_mode === true} onChange={v => upd("developer_mode", v)} />
          </ToggleRow>
        </Card>

        <SaveBtn onClick={saveProfile} disabled={saving()}>
          {saving() ? "Speichert…" : saved() ? "✓ Gespeichert!" : "Speichern"}
        </SaveBtn>
      </Show>
    </Wrapper>
  );
}

function ColorRow(props: { colors: string[]; selected: string; onSelect: (c: string) => void }) {
  return (
    <div class={css({ display: "flex", flexWrap: "wrap", gap: "6px", margin: "4px 0" })}>
      <For each={props.colors}>
        {(c) => (
          <div
            onClick={() => props.onSelect(c)}
            style={{ background: c }}
            class={css({
              width: "24px", height: "24px", borderRadius: "50%", cursor: "pointer",
              border: "2px solid transparent", transition: "transform 0.1s",
              "&:hover": { transform: "scale(1.15)" },
            })}
            style:outline={props.selected === c ? "2px solid var(--md-sys-color-on-surface)" : undefined}
            style:outline-offset={props.selected === c ? "2px" : undefined}
          />
        )}
      </For>
    </div>
  );
}

function Toggle(props: { checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <div
      onClick={() => props.onChange(!props.checked)}
      class={css({
        width: "44px", height: "24px", borderRadius: "12px", cursor: "pointer",
        transition: "background 0.2s", flexShrink: 0, position: "relative",
      })}
      style={{ background: props.checked ? "var(--md-sys-color-primary)" : "var(--md-sys-color-outline)" }}
    >
      <div class={css({
        position: "absolute", top: "3px", width: "18px", height: "18px",
        borderRadius: "50%", background: "white", transition: "left 0.2s",
      })}
        style={{ left: props.checked ? "23px" : "3px" }}
      />
    </div>
  );
}


const colorInput = css({ width: "36px", height: "28px", borderRadius: "6px", border: "none", cursor: "pointer", background: "none", padding: 0 });
const Wrapper = styled("div", { base: { display: "flex", flexDirection: "column", gap: "12px" } });
const TabBar = styled("div", { base: { display: "flex", borderBottom: "1px solid var(--md-sys-color-outline-variant)", gap: "4px", marginBottom: "4px" } });
const TabBtn = styled("button", { base: { padding: "8px 16px", background: "none", border: "none", borderBottom: "2px solid transparent", cursor: "pointer", color: "var(--md-sys-color-on-surface-variant)", fontWeight: 600, fontSize: "0.88em", fontFamily: "inherit", transition: "all 0.15s" }, variants: { active: { true: { color: "var(--md-sys-color-primary)", borderBottomColor: "var(--md-sys-color-primary)" } } } });
const Card = styled("div", { base: { background: "var(--md-sys-color-surface-container)", borderRadius: "10px", padding: "14px 16px", display: "flex", flexDirection: "column", gap: "10px" } });
const CardTitle = styled("div", { base: { fontWeight: 700, fontSize: "0.95em" } });
const Label = styled("div", { base: { fontSize: "0.78em", fontWeight: 700, opacity: 0.6, letterSpacing: "0.04em", margin: "6px 0 2px" } });
const SmallLabel = styled("div", { base: { fontSize: "0.8em", opacity: 0.5 } });
const BtnRow = styled("div", { base: { display: "flex", gap: "6px", flexWrap: "wrap" } });
const PillBtn = styled("button", { base: { padding: "5px 12px", borderRadius: "20px", border: "1.5px solid var(--md-sys-color-outline-variant)", background: "transparent", color: "var(--md-sys-color-on-surface)", cursor: "pointer", fontSize: "0.85em", fontWeight: 500, fontFamily: "inherit", transition: "all 0.15s", "&:hover": { opacity: 0.8 } }, variants: { active: { true: { background: "var(--md-sys-color-primary)", color: "var(--md-sys-color-on-primary)", borderColor: "var(--md-sys-color-primary)" } } } });
const TwoCol = styled("div", { base: { display: "grid", gridTemplateColumns: "1fr auto", gap: "16px", alignItems: "start" } });
const PreviewBox = styled("div", { base: { display: "flex", flexDirection: "column", alignItems: "center", gap: "6px", paddingTop: "20px" } });
const BannerPrev = styled("div", { base: { width: "100px", height: "60px", borderRadius: "8px", flexShrink: 0, marginTop: "20px" } });
const ToggleRow = styled("div", { base: { display: "flex", alignItems: "center", justifyContent: "space-between", gap: "12px" } });
const Divider = styled("div", { base: { height: "1px", background: "var(--md-sys-color-outline-variant)", opacity: 0.3 } });
const SaveBtn = styled("button", { base: { padding: "10px 24px", borderRadius: "8px", background: "var(--md-sys-color-primary)", color: "var(--md-sys-color-on-primary)", border: "none", cursor: "pointer", fontWeight: 600, fontSize: "0.95em", alignSelf: "flex-start", fontFamily: "inherit", "&:hover": { opacity: 0.9 }, "&:disabled": { opacity: 0.5, cursor: "not-allowed" } } });
