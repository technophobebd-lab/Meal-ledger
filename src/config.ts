export const GITHUB_OWNER = 'technophobebd-lab';
export const GITHUB_REPO = 'Meal-ledger';
export const APP_VERSION = '1.0.0';
export const APP_NAME = 'Apartment Meal Ledger';

export interface ReleaseInfo {
  tagName: string;
  version: string;
  apkUrl: string;
  hasNewer: boolean;
}

export function normalizeSemver(tag: string): string {
  return tag.trim().replace(/^v/i, '').split('-')[0];
}

export function compareSemver(a: string, b: string): number {
  const pa = normalizeSemver(a).split('.').map((n) => parseInt(n, 10) || 0);
  const pb = normalizeSemver(b).split('.').map((n) => parseInt(n, 10) || 0);
  const len = Math.max(pa.length, pb.length, 3);
  for (let i = 0; i < len; i++) {
    const na = pa[i] || 0;
    const nb = pb[i] || 0;
    if (na > nb) return 1;
    if (na < nb) return -1;
  }
  return 0;
}

const SESSION_RELEASE_KEY = 'meal_ledger_github_release_v1';

export async function fetchLatestRelease(forceRefresh = false): Promise<ReleaseInfo | null> {
  if (!forceRefresh) {
    try {
      const cached = sessionStorage.getItem(SESSION_RELEASE_KEY);
      if (cached) {
        return JSON.parse(cached) as ReleaseInfo;
      }
    } catch {
      // ignore sessionStorage errors
    }
  }

  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return null;
  }

  try {
    const res = await fetch(`https://api.github.com/repos/${GITHUB_OWNER}/${GITHUB_REPO}/releases/latest`, {
      headers: { Accept: 'application/vnd.github+json' },
    });
    if (!res.ok) return null;

    const data = await res.json();
    const tagName: string = data.tag_name || `v${APP_VERSION}`;
    const version = normalizeSemver(tagName);
    const apkAsset = Array.isArray(data.assets)
      ? data.assets.find((a: { name?: string }) => typeof a.name === 'string' && a.name.toLowerCase().endsWith('.apk'))
      : null;

    const apkUrl: string =
      apkAsset?.browser_download_url ||
      `https://github.com/${GITHUB_OWNER}/${GITHUB_REPO}/releases/download/${tagName}/MealLedger-v${version}.apk`;

    const info: ReleaseInfo = {
      tagName,
      version,
      apkUrl,
      hasNewer: compareSemver(version, APP_VERSION) > 0,
    };

    try {
      sessionStorage.setItem(SESSION_RELEASE_KEY, JSON.stringify(info));
    } catch {
      // ignore
    }
    return info;
  } catch {
    return null;
  }
}
