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

export async function sendKhanavalChatMessage(
  payload: KhanavalChatPayload
): Promise<string> {
  const url = getN8nChatWebhookUrl();
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });

  if (!res.ok) {
    throw new Error(`n8n webhook failed (${res.status})`);
  }

  const data = await res.json().catch(() => null);
  if (typeof data === 'string') return data;
  return (
    data?.output ??
    data?.reply ??
    data?.text ??
    data?.message ??
    'Received by Khanaval n8n workflow.'
  );
}
