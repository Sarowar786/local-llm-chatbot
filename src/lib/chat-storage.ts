import { DEFAULT_SYSTEM_PROMPT_CONFIG, SYSTEM_PROMPT_PRESETS } from "@/lib/prompts";
import type {
  ChatMessage,
  Conversation,
  MessageRole,
  SystemPromptConfig,
} from "@/types/chat";

const CONVERSATIONS_STORAGE_KEY = "voxa_conversations_v1";
const ACTIVE_CONVERSATION_KEY = "voxa_active_conversation_id_v1";
const SYSTEM_PROMPT_STORAGE_KEY = "voxa_system_prompt_v1";

/**
 * Single configurable limit for non-system messages sent to llama.cpp per request.
 * Keeps up to 12 recent messages (6 user/assistant pairs) while always preserving
 * the system prompt separately.
 */
export const MAX_CONTEXT_MESSAGES = 12;

export function generateId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

export function createEmptyConversation(): Conversation {
  const now = Date.now();
  return {
    id: generateId(),
    title: "New Chat",
    messages: [],
    createdAt: now,
    updatedAt: now,
  };
}

export function deriveConversationTitle(content: string): string {
  const normalized = content.replace(/\s+/g, " ").trim();
  if (!normalized) return "New Chat";
  if (normalized.length <= 42) return normalized;

  const sliced = normalized.slice(0, 42);
  const lastSpace = sliced.lastIndexOf(" ");
  return (lastSpace > 18 ? sliced.slice(0, lastSpace) : sliced).trim() + "…";
}

/**
 * Trims conversation history to at most MAX_CONTEXT_MESSAGES while keeping
 * user/assistant pairs aligned and never leaking messages across conversations.
 */
export function buildContextWindowMessages(
  messages: ChatMessage[],
  limit: number = MAX_CONTEXT_MESSAGES
): Array<{ role: MessageRole; content: string }> {
  const validMessages = messages.filter(
    (msg) =>
      (msg.role === "user" || msg.role === "assistant") &&
      msg.content.trim().length > 0
  );

  if (validMessages.length <= limit) {
    return validMessages.map((msg) => ({
      role: msg.role,
      content: msg.content,
    }));
  }

  let windowed = validMessages.slice(validMessages.length - limit);

  // If trimming split a user/assistant pair and left an orphaned assistant message
  // at the start of the window, drop that leading assistant message so pairs stay intact.
  while (windowed.length > 1 && windowed[0].role === "assistant") {
    windowed = windowed.slice(1);
  }

  return windowed.map((msg) => ({
    role: msg.role,
    content: msg.content,
  }));
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isValidChatMessage(value: unknown): value is ChatMessage {
  if (!isRecord(value)) return false;
  return (
    typeof value.id === "string" &&
    (value.role === "user" || value.role === "assistant") &&
    typeof value.content === "string" &&
    typeof value.createdAt === "number"
  );
}

function isValidConversation(value: unknown): value is Conversation {
  if (!isRecord(value)) return false;
  return (
    typeof value.id === "string" &&
    typeof value.title === "string" &&
    Array.isArray(value.messages) &&
    value.messages.every(isValidChatMessage) &&
    typeof value.createdAt === "number" &&
    typeof value.updatedAt === "number"
  );
}

export function loadConversations(): Conversation[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(CONVERSATIONS_STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(isValidConversation)
      .sort((a, b) => b.updatedAt - a.updatedAt);
  } catch {
    return [];
  }
}

export function saveConversations(conversations: Conversation[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(
      CONVERSATIONS_STORAGE_KEY,
      JSON.stringify(conversations)
    );
  } catch {
    // Ignore storage quota failures gracefully
  }
}

export function loadActiveConversationId(): string | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage.getItem(ACTIVE_CONVERSATION_KEY);
  } catch {
    return null;
  }
}

export function saveActiveConversationId(id: string | null): void {
  if (typeof window === "undefined") return;
  try {
    if (id) {
      window.localStorage.setItem(ACTIVE_CONVERSATION_KEY, id);
    } else {
      window.localStorage.removeItem(ACTIVE_CONVERSATION_KEY);
    }
  } catch {
    // Ignore storage errors
  }
}

export function loadSystemPromptConfig(): SystemPromptConfig {
  if (typeof window === "undefined") return DEFAULT_SYSTEM_PROMPT_CONFIG;
  try {
    const raw = window.localStorage.getItem(SYSTEM_PROMPT_STORAGE_KEY);
    if (!raw) return DEFAULT_SYSTEM_PROMPT_CONFIG;
    const parsed: unknown = JSON.parse(raw);
    if (!isRecord(parsed)) return DEFAULT_SYSTEM_PROMPT_CONFIG;

    const presetId = parsed.activePresetId;
    const isValidPreset =
      presetId === "general" ||
      presetId === "coding" ||
      presetId === "tutor" ||
      presetId === "custom";

    if (!isValidPreset) return DEFAULT_SYSTEM_PROMPT_CONFIG;

    const customPrompt =
      typeof parsed.customPrompt === "string"
        ? parsed.customPrompt
        : SYSTEM_PROMPT_PRESETS[0].prompt;

    return {
      activePresetId: presetId,
      customPrompt,
    };
  } catch {
    return DEFAULT_SYSTEM_PROMPT_CONFIG;
  }
}

export function saveSystemPromptConfig(config: SystemPromptConfig): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(SYSTEM_PROMPT_STORAGE_KEY, JSON.stringify(config));
  } catch {
    // Ignore storage errors
  }
}

export function clearAllStoredConversations(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(CONVERSATIONS_STORAGE_KEY);
    window.localStorage.removeItem(ACTIVE_CONVERSATION_KEY);
  } catch {
    // Ignore storage errors
  }
}
