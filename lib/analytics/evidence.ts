import { createHash, randomUUID } from "node:crypto";

export const cohorts = [
  "development",
  "automated",
  "qa",
  "owner",
  "controlled_external",
  "verified_external",
  "unknown",
] as const;
export type Cohort = (typeof cohorts)[number];

export function deployment(env: Record<string, string | undefined>) {
  const environment =
    env.VERCEL_ENV === "production" || env.VERCEL_ENV === "preview"
      ? env.VERCEL_ENV
      : env.NODE_ENV === "development"
        ? "development"
        : env.ROOM_STORE === "memory"
          ? "isolated"
          : "unknown";
  const revision = env.VERCEL_GIT_COMMIT_SHA ?? env.USVSUS_BUILD ?? "";
  const build = /^[a-f0-9]{7,40}$/.test(revision) ? revision.slice(0, 12) : "unknown";
  let cohort: Cohort = "unknown";
  // A dedicated, access-controlled study deployment only. Never infer identity from an ad label or a public launch.
  if (environment === "development") cohort = "development";
  else if (environment === "isolated" && env.USVSUS_E2E === "1") cohort = "automated";
  else if ((environment === "preview" || environment === "isolated") && env.USVSUS_PRIVATE_STUDY === "1") {
    cohort =
      (["qa", "owner", "controlled_external", "verified_external"] as const).find((c) => env.USVSUS_COHORT === c) ??
      "unknown";
  }
  return { schema: 2, environment, build, cohort };
}

function digest(scope: string, value: string) {
  return createHash("sha256")
    .update("usvsus:v2:" + scope + ":" + value)
    .digest("hex")
    .slice(0, 32);
}
export function delivery(name: string, id?: string) {
  return id ? digest("delivery:" + name, id) : randomUUID();
}

export function linkage(
  allowed: boolean,
  visitor?: string,
  session?: string,
  mobile?: string | null,
): { platform?: string; visitor?: string; visit?: string } {
  if (!allowed) return {};
  const valid = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
  return {
    ...(visitor && valid.test(visitor) ? { visitor: digest("visitor", visitor) } : {}),
    ...(session && valid.test(session) ? { visit: digest("visit", session) } : {}),
    platform: mobile === "?1" ? "mobile" : mobile === "?0" ? "non_mobile" : "unknown",
  };
}
