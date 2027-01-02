/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_GOOGLE_MAPS_API_KEY?: string;
  readonly VITE_N8N_CHAT_WEBHOOK_URL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}

interface KhanavalRuntimeConfig {
  readonly n8nChatWebhookUrl?: string;
}

interface Window {
  __KHANAVAL_CONFIG__?: KhanavalRuntimeConfig;
}
