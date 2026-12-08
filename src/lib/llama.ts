import type {
  ChatApiErrorCode,
  ChatApiSuccessResponse,
  HealthCheckResponse,
  MessageMetrics,
  MessageRole,
} from "@/types/chat";

const DEFAULT_LLAMA_API_URL = "http://127.0.0.1:8080/v1/chat/completions";
const DEFAULT_REQUEST_TIMEOUT_MS = 60_000;
const HEALTH_CHECK_TIMEOUT_MS = 3_500;
export const DEFAULT_MODEL_DISPLAY_NAME = "Gemma 3 1B";

interface LlamaCompletionPayload {
  messages: Array<{
    role: MessageRole;
    content: string;
  }>;
  temperature: number;
  max_tokens: number;
  stream: false;
}

interface LlamaChoice {
  message?: {
    role?: string;
    content?: unknown;
  };
}

interface LlamaUsage {
  prompt_tokens?: unknown;
  completion_tokens?: unknown;
  total_tokens?: unknown;
}

interface LlamaTimings {
  prompt_n?: unknown;
  prompt_ms?: unknown;
  predicted_n?: unknown;
  predicted_ms?: unknown;
  predicted_per_second?: unknown;
}

interface LlamaRawResponse {
  model?: unknown;
  choices?: unknown;
  usage?: LlamaUsage;
  timings?: LlamaTimings;
  error?: {
    message?: unknown;
    type?: unknown;
    code?: unknown;
  };
}

export class LlamaBackendError extends Error {
  readonly code: ChatApiErrorCode;
  readonly statusCode: number;

  constructor(message: string, code: ChatApiErrorCode, statusCode: number) {
    super(message);
    this.name = "LlamaBackendError";
    this.code = code;
    this.statusCode = statusCode;
  }
}

function getLlamaApiUrl(): string {
  const configured = process.env.LLAMA_API_URL?.trim();
  return configured && configured.length > 0 ? configured : DEFAULT_LLAMA_API_URL;
}

function getLlamaBaseOrigin(): string {
  const apiUrl = getLlamaApiUrl();
  const parsed = new URL(apiUrl);
  return parsed.origin;
}

function asFiniteNumber(value: unknown): number | undefined {
  return typeof value === "number" && Number.isFinite(value) ? value : undefined;
}

function isConnectionRefusedError(err: unknown): boolean {
  if (!(err instanceof Error)) return false;
  const msg = err.message.toLowerCase();
  const cause = (err as Error & { cause?: { code?: string; message?: string } }).cause;
  const causeCode = cause?.code?.toUpperCase() ?? "";
  const causeMsg = cause?.message?.toLowerCase() ?? "";

  return (
    causeCode === "ECONNREFUSED" ||
    causeCode === "ECONNRESET" ||
    causeCode === "ENOTFOUND" ||
    msg.includes("econnrefused") ||
    msg.includes("fetch failed") ||
    causeMsg.includes("econnrefused")
  );
}

function extractMetrics(raw: LlamaRawResponse, durationMs: number): MessageMetrics {
  const usage = raw.usage;
  const timings = raw.timings;

  const promptTokens =
    asFiniteNumber(usage?.prompt_tokens) ?? asFiniteNumber(timings?.prompt_n);
  const completionTokens =
    asFiniteNumber(usage?.completion_tokens) ?? asFiniteNumber(timings?.predicted_n);
  const totalTokens =
    asFiniteNumber(usage?.total_tokens) ??
    (promptTokens !== undefined && completionTokens !== undefined
      ? promptTokens + completionTokens
      : undefined);

  const promptMs = asFiniteNumber(timings?.prompt_ms);
  const predictedMs = asFiniteNumber(timings?.predicted_ms);

  let tokensPerSecond = asFiniteNumber(timings?.predicted_per_second);
  if (
    tokensPerSecond === undefined &&
    completionTokens !== undefined &&
    predictedMs !== undefined &&
    predictedMs > 0
  ) {
    tokensPerSecond = (completionTokens / predictedMs) * 1000;
  }

  return {
    durationMs,
    promptTokens,
    completionTokens,
    totalTokens,
    tokensPerSecond:
      tokensPerSecond !== undefined ? Number(tokensPerSecond.toFixed(1)) : undefined,
    promptMs: promptMs !== undefined ? Math.round(promptMs) : undefined,
    predictedMs: predictedMs !== undefined ? Math.round(predictedMs) : undefined,
  };
}

export async function requestLlamaCompletion(params: {
  messages: Array<{ role: MessageRole; content: string }>;
  temperature?: number;
  maxTokens?: number;
  signal?: AbortSignal;
}): Promise<ChatApiSuccessResponse> {
  const apiUrl = getLlamaApiUrl();
  const payload: LlamaCompletionPayload = {
    messages: params.messages,
    temperature: params.temperature ?? 0.7,
    max_tokens: params.maxTokens ?? 512,
    stream: false,
  };

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort("timeout"), DEFAULT_REQUEST_TIMEOUT_MS);

  const onExternalAbort = () => {
    controller.abort("client_aborted");
  };
  if (params.signal) {
    if (params.signal.aborted) {
      clearTimeout(timeoutId);
      throw new LlamaBackendError("Request was cancelled.", "INFERENCE_ERROR", 499);
    }
    params.signal.addEventListener("abort", onExternalAbort, { once: true });
  }

  const startedAt = Date.now();

  try {
    const response = await fetch(apiUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
      signal: controller.signal,
      cache: "no-store",
    });

    const durationMs = Date.now() - startedAt;

    if (response.status === 503) {
      throw new LlamaBackendError(
        "The local Gemma model is unavailable or still loading in llama.cpp.",
        "MODEL_UNAVAILABLE",
        503
      );
    }

    let rawData: LlamaRawResponse;
    try {
      rawData = (await response.json()) as LlamaRawResponse;
    } catch {
      throw new LlamaBackendError(
        "Received a malformed non-JSON response from the local llama.cpp server.",
        "INVALID_RESPONSE",
        502
      );
    }

    if (!response.ok) {
      const serverMessage =
        typeof rawData.error?.message === "string" && rawData.error.message.trim().length > 0
          ? rawData.error.message
          : `Local inference failed with status ${response.status}.`;
      throw new LlamaBackendError(serverMessage, "INFERENCE_ERROR", response.status);
    }

    if (!Array.isArray(rawData.choices) || rawData.choices.length === 0) {
      throw new LlamaBackendError(
        "The local model returned an invalid response structure (missing choices).",
        "INVALID_RESPONSE",
        502
      );
    }

    const firstChoice = rawData.choices[0] as LlamaChoice | undefined;
    const content = firstChoice?.message?.content;

    if (typeof content !== "string") {
      throw new LlamaBackendError(
        "The local model returned an invalid message format.",
        "INVALID_RESPONSE",
        502
      );
    }

    return {
      content: content.trim(),
      model: typeof rawData.model === "string" ? rawData.model : undefined,
      metrics: extractMetrics(rawData, durationMs),
    };
  } catch (err) {
    if (err instanceof LlamaBackendError) {
      throw err;
    }

    if (err instanceof Error && err.name === "AbortError") {
      if (controller.signal.reason === "client_aborted") {
        throw new LlamaBackendError("Generation stopped by user.", "INFERENCE_ERROR", 499);
      }
      throw new LlamaBackendError(
        "The local model took too long to respond and the request timed out.",
        "TIMEOUT",
        504
      );
    }

    if (isConnectionRefusedError(err)) {
      throw new LlamaBackendError(
        "Cannot connect to the local llama.cpp server. Please verify llama-server is running.",
        "CONNECTION_REFUSED",
        503
      );
    }

    throw new LlamaBackendError(
      "An unexpected error occurred while communicating with the local model.",
      "INFERENCE_ERROR",
      500
    );
  } finally {
    clearTimeout(timeoutId);
    if (params.signal) {
      params.signal.removeEventListener("abort", onExternalAbort);
    }
  }
}

export async function checkLlamaHealth(): Promise<HealthCheckResponse> {
  const origin = getLlamaBaseOrigin();
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), HEALTH_CHECK_TIMEOUT_MS);
  const startedAt = Date.now();

  try {
    const healthRes = await fetch(`${origin}/health`, {
      method: "GET",
      signal: controller.signal,
      cache: "no-store",
    });

    const latencyMs = Date.now() - startedAt;

    if (healthRes.status === 503) {
      return {
        status: "disconnected",
        modelName: DEFAULT_MODEL_DISPLAY_NAME,
        latencyMs,
        details: "Model is currently loading or unavailable",
      };
    }

    if (!healthRes.ok) {
      return {
        status: "disconnected",
        modelName: DEFAULT_MODEL_DISPLAY_NAME,
        latencyMs,
        details: `Server health check returned HTTP ${healthRes.status}`,
      };
    }

    let modelName = DEFAULT_MODEL_DISPLAY_NAME;
    try {
      const modelsRes = await fetch(`${origin}/v1/models`, {
        method: "GET",
        signal: controller.signal,
        cache: "no-store",
      });
      if (modelsRes.ok) {
        const modelsJson = (await modelsRes.json()) as {
          data?: Array<{ id?: string }>;
        };
        const reportedId = modelsJson.data?.[0]?.id;
        if (typeof reportedId === "string" && reportedId.toLowerCase().includes("gemma")) {
          modelName = DEFAULT_MODEL_DISPLAY_NAME;
        }
      }
    } catch {
      // Keep default display name if /v1/models is disabled or unavailable
    }

    return {
      status: "connected",
      modelName,
      latencyMs,
    };
  } catch (err) {
    if (err instanceof Error && err.name === "AbortError") {
      return {
        status: "disconnected",
        modelName: DEFAULT_MODEL_DISPLAY_NAME,
        details: "Health check timed out",
      };
    }

    return {
      status: "disconnected",
      modelName: DEFAULT_MODEL_DISPLAY_NAME,
      details: "Local llama.cpp server is not running",
    };
  } finally {
    clearTimeout(timeoutId);
  }
}
