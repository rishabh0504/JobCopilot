import { SanitizedPage } from '../../web-extractor/types/page.type';

export interface JobSessionData {
  url: string;
  title: string;
  extractedPage: SanitizedPage;
  output: string;
  status: 'streaming' | 'completed' | 'error';
  timestamp: number;
}

const SESSION_PREFIX = 'job_copilot:';

function getStorageArea(): chrome.storage.StorageArea {
  // Use chrome.storage.local for permanent persistent memory across browser restarts
  if (chrome.storage?.local) {
    return chrome.storage.local;
  }
  return chrome.storage?.session;
}

/**
 * Normalizes URL to use as a consistent session key (removes hash & transient tracking params).
 */
export function normalizeJobUrl(rawUrl: string): string {
  try {
    const parsed = new URL(rawUrl);
    // Keep hostname + pathname for clean per-job uniqueness
    return `${parsed.origin}${parsed.pathname}`;
  } catch {
    return rawUrl;
  }
}

function getSessionKey(normalizedUrl: string): string {
  return `${SESSION_PREFIX}${normalizedUrl}`;
}

/**
 * Saves a job analysis to session storage (persists across popup closes).
 */
export async function saveJobSession(data: JobSessionData): Promise<void> {
  const storage = getStorageArea();
  if (!storage) return;
  const key = getSessionKey(normalizeJobUrl(data.url));
  await storage.set({ [key]: data });
}

/**
 * Updates the output or status of an existing session.
 */
export async function updateJobSession(
  url: string,
  updates: Partial<Omit<JobSessionData, 'url'>>,
): Promise<void> {
  const storage = getStorageArea();
  if (!storage) return;
  const key = getSessionKey(normalizeJobUrl(url));
  const result = await storage.get(key);
  const existing = result[key] as JobSessionData | undefined;
  if (existing) {
    await storage.set({
      [key]: { ...existing, ...updates, timestamp: Date.now() },
    });
  }
}

/**
 * Retrieves the job analysis for a specific URL from session storage.
 */
export async function getJobSession(url: string): Promise<JobSessionData | null> {
  const storage = getStorageArea();
  if (!storage) return null;
  const key = getSessionKey(normalizeJobUrl(url));
  const result = await storage.get(key);
  return (result[key] as JobSessionData) || null;
}

/**
 * Clears all job analysis sessions, match reports, and tailored resumes from both local and session storage.
 */
export async function clearAllJobSessions(): Promise<void> {
  const prefixes = [
    'job_copilot:',
    'job_copilot_match:',
    'match_status:',
    'job_copilot_resume:',
    'resume_status:',
  ];

  if (chrome.storage?.local) {
    const allLocal = await chrome.storage.local.get(null);
    const localKeys = Object.keys(allLocal).filter((k) =>
      prefixes.some((p) => k.startsWith(p))
    );
    if (localKeys.length > 0) {
      await chrome.storage.local.remove(localKeys);
    }
  }

  if (chrome.storage?.session) {
    const allSession = await chrome.storage.session.get(null);
    const sessionKeys = Object.keys(allSession).filter((k) =>
      prefixes.some((p) => k.startsWith(p))
    );
    if (sessionKeys.length > 0) {
      await chrome.storage.session.remove(sessionKeys);
    }
  }
}

/**
 * Deletes a specific job session and its related match and resume data.
 */
export async function deleteJobSession(url: string): Promise<void> {
  const normalizedUrl = normalizeJobUrl(url);
  const keysToRemove = [
    `job_copilot:${normalizedUrl}`,
    `job_copilot_match:${normalizedUrl}`,
    `match_status:${normalizedUrl}`,
    `job_copilot_resume:${normalizedUrl}`,
    `resume_status:${normalizedUrl}`,
  ];

  if (chrome.storage?.local) {
    await chrome.storage.local.remove(keysToRemove).catch(() => {});
  }
  if (chrome.storage?.session) {
    await chrome.storage.session.remove(keysToRemove).catch(() => {});
  }
}

/**
 * Gets the count of currently cached job sessions from local and session storage.
 */
export async function getJobSessionCount(): Promise<number> {
  const localData = chrome.storage?.local ? await chrome.storage.local.get(null) : {};
  const sessionData = chrome.storage?.session ? await chrome.storage.session.get(null) : {};
  const merged = { ...sessionData, ...localData };
  return Object.keys(merged).filter((k) => k.startsWith(SESSION_PREFIX)).length;
}
