import { NextRequest, NextResponse } from "next/server";
import { LlamaBackendError, requestLlamaCompletion } from "@/lib/llama";
import type { ChatApiErrorResponse, MessageRole } from "@/types/chat";

interface IncomingMessage {
  role?: unknown;
  content?: unknown;
}

interface IncomingChatBody {
  messages?: unknown;
  systemPrompt?: unknown;
  temperature?: unknown;
  maxTokens?: unknown;
}

const VALID_ROLES = new Set<MessageRole>(["system", "user", "assistant"]);

function errorResponse(
  error: string,
  code: ChatApiErrorResponse["code"],
  status: number
) {
  return NextResponse.json<ChatApiErrorResponse>({ error, code }, { status });
}

export async function POST(request: NextRequest) {
  let body: IncomingChatBody;
  try {
    body = (await request.json()) as IncomingChatBody;
  } catch {
    return errorResponse("Invalid JSON request body.", "VALIDATION_ERROR", 400);
  }

  if (!Array.isArray(body.messages) || body.messages.length === 0) {
    return errorResponse(
      "Messages array is required and cannot be empty.",
      "VALIDATION_ERROR",
      400
    );
  }

  const sanitizedMessages: Array<{ role: MessageRole; content: string }> = [];

  const systemPrompt =
    typeof body.systemPrompt === "string" && body.systemPrompt.trim().length > 0
      ? body.systemPrompt.trim()
      : "You are a helpful, accurate, and concise AI assistant.";

  for (const item of body.messages as IncomingMessage[]) {
    if (
      !item ||
      typeof item !== "object" ||
      typeof item.role !== "string" ||
      !VALID_ROLES.has(item.role as MessageRole) ||
      typeof item.content !== "string"
    ) {
      return errorResponse(
        "Each message must include a valid role and string content.",
        "VALIDATION_ERROR",
        400
      );
    }

    const trimmed = item.content.trim();
    if (trimmed.length === 0) {
      continue;
    }

    if (item.role !== "system") {
      sanitizedMessages.push({
        role: item.role as MessageRole,
        content: trimmed,
      });
    }
  }

  if (sanitizedMessages.length === 0) {
    return errorResponse("Message cannot be empty.", "VALIDATION_ERROR", 400);
  }

  const lastMessage = sanitizedMessages[sanitizedMessages.length - 1];
  if (lastMessage.role !== "user") {
    return errorResponse(
      "The latest message in the conversation must be from the user.",
      "VALIDATION_ERROR",
      400
    );
  }

  const temperature =
    typeof body.temperature === "number" &&
    Number.isFinite(body.temperature) &&
    body.temperature >= 0 &&
    body.temperature <= 2
      ? body.temperature
      : 0.7;

  const maxTokens =
    typeof body.maxTokens === "number" &&
    Number.isFinite(body.maxTokens) &&
    body.maxTokens >= 64 &&
    body.maxTokens <= 4096
      ? Math.round(body.maxTokens)
      : 512;

  const finalMessages: Array<{ role: MessageRole; content: string }> = [
    { role: "system", content: systemPrompt },
    ...sanitizedMessages,
  ];

  try {
    const result = await requestLlamaCompletion({
      messages: finalMessages,
      temperature,
      maxTokens,
      signal: request.signal,
    });

    return NextResponse.json(result, { status: 200 });
  } catch (err) {
    if (err instanceof LlamaBackendError) {
      return errorResponse(err.message, err.code, err.statusCode);
    }

    return errorResponse(
      "Unexpected error during local model inference.",
      "INFERENCE_ERROR",
      500
    );
  }
}
