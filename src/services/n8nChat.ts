export interface KhanavalChatPayload {
  sessionId: string;
  chatInput: string;
  role: 'user' | 'guest' | 'owner';
  areaLabel?: string;
  radiusKm?: number;
  selectedMessId?: string | null;
  ownedMessId?: string | null;
}

const DEFAULT_WEBHOOK_URL =
  'https://nihal30.app.n8n.cloud/webhook/ff1dd0c6-2528-4b7f-a876-e2c272f915de/chat';

const CHAT_SESSION_KEY = 'khanaval_n8n_chat_session_v1';
const N8N_TIMEOUT_MS = 60_000;

export function getKhanavalChatSessionId(): string {
  try {
    const existing = sessionStorage.getItem(CHAT_SESSION_KEY);
    if (existing) return existing;
    const created = `kh_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    sessionStorage.setItem(CHAT_SESSION_KEY, created);
    return created;
  } catch {
    return `kh_${Date.now()}`;
  }
}

export function getN8nChatWebhookUrl(): string {
  const envUrl = import.meta.env?.VITE_N8N_CHAT_WEBHOOK_URL?.trim();
  const winUrl =
    typeof window !== 'undefined'
      ? window.__KHANAVAL_CONFIG__?.n8nChatWebhookUrl?.trim()
      : undefined;
  return envUrl || winUrl || DEFAULT_WEBHOOK_URL;
}

function extractN8nText(data: unknown): string | null {
  if (typeof data === 'string') {
    const trimmed = data.trim();
    return trimmed.length > 0 ? trimmed : null;
  }
  if (Array.isArray(data)) {
    for (const entry of data) {
      const extracted = extractN8nText(entry);
      if (extracted) return extracted;
    }
    return null;
  }
  if (data && typeof data === 'object') {
    const obj = data as Record<string, unknown>;
    const directCandidates = [
      obj.output,
      obj.reply,
      obj.text,
      obj.message,
      obj.response,
      obj.answer,
    ];
    for (const candidate of directCandidates) {
      if (typeof candidate === 'string' && candidate.trim().length > 0) {
        return candidate.trim();
      }
    }
    if (obj.json) {
      const nested = extractN8nText(obj.json);
      if (nested) return nested;
    }
    if (obj.data) {
      const nested = extractN8nText(obj.data);
      if (nested) return nested;
    }
  }
  return null;
}

export async function sendKhanavalChatMessage(
  payload: KhanavalChatPayload
): Promise<string> {
  const url = getN8nChatWebhookUrl();
  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), N8N_TIMEOUT_MS);

  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });

    if (!res.ok) {
      throw new Error(`n8n workflow error (${res.status})`);
    }

    const rawText = await res.text();
    let parsed: unknown = rawText;
    try {
      parsed = rawText ? JSON.parse(rawText) : null;
    } catch {
      // Plain text response from n8n
    }

    const output = extractN8nText(parsed);
    if (!output) {
      throw new Error('Empty response from n8n workflow.');
    }
    return output;
  } finally {
    window.clearTimeout(timeoutId);
  }
}
