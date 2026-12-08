export type MessageRole = "system" | "user" | "assistant";

export type FeedbackVote = "up" | "down" | null;

export interface MessageMetrics {
  durationMs: number;
  promptTokens?: number;
  completionTokens?: number;
  totalTokens?: number;
  tokensPerSecond?: number;
  promptMs?: number;
  predictedMs?: number;
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  createdAt: number;
  feedback?: FeedbackVote;
  metrics?: MessageMetrics;
}

export interface Conversation {
  id: string;
  title: string;
  messages: ChatMessage[];
  createdAt: number;
  updatedAt: number;
}

export type SystemPromptPresetId = "general" | "coding" | "tutor" | "custom";

export interface SystemPromptPreset {
  id: Exclude<SystemPromptPresetId, "custom">;
  name: string;
  description: string;
  prompt: string;
}

export interface SystemPromptConfig {
  activePresetId: SystemPromptPresetId;
  customPrompt: string;
}

export type ModelConnectionStatus = "connected" | "disconnected" | "checking";

export interface HealthCheckResponse {
  status: Exclude<ModelConnectionStatus, "checking">;
  modelName: string;
  latencyMs?: number;
  details?: string;
}

export type ChatApiErrorCode =
  | "CONNECTION_REFUSED"
  | "MODEL_UNAVAILABLE"
  | "TIMEOUT"
  | "INVALID_RESPONSE"
  | "VALIDATION_ERROR"
  | "INFERENCE_ERROR";

export interface ChatApiRequestPayload {
  messages: Array<{
    role: MessageRole;
    content: string;
  }>;
  systemPrompt: string;
  temperature?: number;
  maxTokens?: number;
}

export interface ChatApiSuccessResponse {
  content: string;
  model?: string;
  metrics: MessageMetrics;
}

export interface ChatApiErrorResponse {
  error: string;
  code: ChatApiErrorCode;
}

export type NavSection = "chats" | "projects" | "templates" | "settings" | "teams";
