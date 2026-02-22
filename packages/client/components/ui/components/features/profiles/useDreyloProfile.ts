import { createResource } from "solid-js";

const PROFILE_API = "/profile-api/api/profile";

export interface DreyloProfile {
  ring_type: "none" | "solid" | "gradient" | "animated";
  ring_color: string;
  ring_gradient: string[];
  banner_color: string;
  banner_gradient: string[];
}

export function useDreyloProfile(userId: () => string | undefined) {
  const [data] = createResource(userId, async (id) => {
    try {
      const res = await fetch(`${PROFILE_API}/${id}`);
      if (!res.ok) return null;
      return res.json() as Promise<DreyloProfile>;
    } catch {
      return null;
    }
  });
  return data;
}

export function getAvatarRingStyle(profile: DreyloProfile | null | undefined, bgColor: string): Record<string, string> {
  if (!profile || profile.ring_type === "none") return {};

  if (profile.ring_type === "solid") {
    return {
      "box-shadow": `0 0 0 3px ${profile.ring_color}, 0 0 0 5px ${bgColor}`,
    };
  }

  if (profile.ring_type === "gradient" || profile.ring_type === "animated") {
    const c1 = profile.ring_gradient[0] ?? "#5865F2";
    const c2 = profile.ring_gradient[1] ?? "#7B68EE";
    const base: Record<string, string> = {
      "border": "3px solid transparent",
      "background": `linear-gradient(${bgColor}, ${bgColor}) padding-box, linear-gradient(135deg, ${c1}, ${c2}) border-box`,
    };
    if (profile.ring_type === "animated") {
      base["animation"] = "dreylo-ring-spin 2s linear infinite";
    }
    return base;
  }

  return {};
}

export function getBannerStyle(profile: DreyloProfile | null | undefined, hasBannerImage: boolean): string {
  if (hasBannerImage || !profile) {
    return "linear-gradient(135deg, #5865F2 0%, #7B68EE 100%)";
  }
  const c1 = profile.banner_color ?? "#5865F2";
  const c2 = profile.banner_gradient?.[1] ?? "#7B68EE";
  return `linear-gradient(135deg, ${c1} 0%, ${c2} 100%)`;
}
