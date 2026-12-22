export const LEGACY_BASE = "/legacy";

export const legacyProjectPath = (id: string) => `${LEGACY_BASE}/project/${id}`;

export const isLegacyHome = (pathname: string) =>
  pathname.replace(/\/+$/, "") === LEGACY_BASE;
