"use client";

import { useEffect, useRef } from "react";
import {
  AlertTriangle,
  ArrowUpRight,
  Code2,
  Lightbulb,
  Mail,
  PauseCircle,
  Pencil,
  RefreshCw,
  Sparkles,
  Terminal,
  X,
} from "lucide-react";
import { ChatMessage } from "@/components/ChatMessage";
import { EMPTY_STATE_SUGGESTIONS } from "@/lib/prompts";
import type { ChatMessage as ChatMessageType, FeedbackVote } from "@/types/chat";

interface ChatWindowProps {
  messages: ChatMessageType[];
  isLoading: boolean;
  isStopped?: boolean;
  editingMessageId: string | null;
  errorMessage: string | null;
  canRetry: boolean;
  onRetry: () => void;
  onDismissError: () => void;
  onDismissStopped?: () => void;
  onStopAndEdit?: () => void;
  onStartEdit: (messageId: string) => void;
  onCancelEdit: () => void;
  onSaveEdit: (messageId: string, newContent: string) => void;
  onSelectSuggestion: (prompt: string) => void;
  onFeedback: (messageId: string, vote: FeedbackVote) => void;
  onRegenerate: (messageId: string) => void;
}

const SUGGESTION_ICONS: Record<string, typeof Code2> = {
  concept: Terminal,
  debug: Code2,
  email: Mail,
  ideas: Lightbulb,
};

export function ChatWindow({
  messages,
  isLoading,
  isStopped = false,
  editingMessageId,
  errorMessage,
  canRetry,
  onRetry,
  onDismissError,
  onDismissStopped,
  onStopAndEdit,
  onStartEdit,
  onCancelEdit,
  onSaveEdit,
  onSelectSuggestion,
  onFeedback,
  onRegenerate,
}: ChatWindowProps) {
  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages.length, isLoading, isStopped, errorMessage]);

  const lastAssistantId = [...messages]
    .reverse()
    .find((msg) => msg.role === "assistant")?.id;

  const lastUserId = [...messages]
    .reverse()
    .find((msg) => msg.role === "user")?.id;

  if (messages.length === 0 && !isLoading) {
    return (
      <div className="voxa-scroll flex-1 overflow-y-auto px-4 sm:px-6 py-8">
        <div className="mx-auto flex min-h-full max-w-3xl flex-col items-center justify-center py-6">
          {/* Cypher Hero Emblem */}
          <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-2xl border border-indigo-400/25 bg-gradient-to-br from-indigo-500/25 via-indigo-500/10 to-teal-400/20 shadow-[0_0_32px_rgba(99,102,241,0.22)]">
            <Sparkles className="h-6 w-6 text-indigo-300" />
          </div>

          <h1 className="text-center text-2xl sm:text-3xl font-semibold tracking-tight text-white">
            How can I help you today?
          </h1>
          <p className="mt-2 max-w-md text-center text-sm text-slate-400">
            Powered locally by Gemma 3 1B via llama.cpp. Your prompts and history stay completely private on this machine.
          </p>

          {errorMessage && (
            <div className="mt-6 flex w-full max-w-2xl items-start justify-between gap-3 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">
              <div className="flex items-start gap-2.5">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
                <span>{errorMessage}</span>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                {canRetry && (
                  <button
                    type="button"
                    onClick={onRetry}
                    className="inline-flex items-center gap-1 rounded-lg border border-rose-400/30 bg-rose-500/15 px-2.5 py-1 text-xs font-medium text-rose-100 hover:bg-rose-500/25 transition-colors cursor-pointer"
                  >
                    <RefreshCw className="h-3 w-3" />
                    <span>Retry</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={onDismissError}
                  aria-label="Dismiss error"
                  className="rounded-lg p-1 text-rose-300/70 hover:bg-rose-500/15 hover:text-rose-100 cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          )}

          {/* Suggested Prompt Cards */}
          <div className="mt-8 grid w-full max-w-2xl grid-cols-1 gap-3 sm:grid-cols-2">
            {EMPTY_STATE_SUGGESTIONS.map((item) => {
              const Icon = SUGGESTION_ICONS[item.id] ?? Sparkles;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectSuggestion(item.prompt)}
                  className="group flex flex-col justify-between rounded-2xl border border-white/[0.07] bg-[#151a25]/90 p-4 text-left transition-all duration-200 hover:-translate-y-0.5 hover:border-indigo-400/35 hover:bg-[#19202e] hover:shadow-[0_8px_24px_rgba(0,0,0,0.3)] cursor-pointer"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-white/[0.07] bg-white/[0.04] text-indigo-300 group-hover:border-indigo-400/30 group-hover:bg-indigo-500/15 transition-colors">
                      <Icon className="h-4 w-4" />
                    </span>
                    <ArrowUpRight className="h-4 w-4 text-slate-600 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-indigo-300" />
                  </div>
                  <div className="mt-3">
                    <p className="text-sm font-medium text-slate-100 group-hover:text-white">
                      {item.title}
                    </p>
                    <p className="mt-1 text-xs text-slate-400">{item.subtitle}</p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="voxa-scroll flex-1 overflow-y-auto px-3 sm:px-6 py-6">
      <div className="mx-auto flex max-w-3xl flex-col gap-6">
        {messages.map((message) => {
          const isLastUser = message.id === lastUserId;
          return (
            <ChatMessage
              key={message.id}
              message={message}
              isLastAssistant={message.id === lastAssistantId}
              isLastUser={isLastUser}
              isGenerating={isLoading}
              isStopped={Boolean(isStopped && isLastUser)}
              isEditing={editingMessageId === message.id}
              onStartEdit={onStartEdit}
              onCancelEdit={onCancelEdit}
              onSaveEdit={onSaveEdit}
              onFeedback={onFeedback}
              onRegenerate={onRegenerate}
            />
          );
        })}

        {isLoading && (
          <div className="flex items-start gap-3 sm:gap-3.5">
            <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-indigo-400/30 bg-indigo-500/15 text-indigo-300">
              <Sparkles className="h-3.5 w-3.5 animate-pulse" />
            </div>
            <div className="space-y-2 pt-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-semibold text-slate-200">CYPHER</span>
                <span className="text-[11px] text-slate-400">
                  Analyzing locally…
                </span>
                {onStopAndEdit && lastUserId && (
                  <button
                    type="button"
                    onClick={onStopAndEdit}
                    className="inline-flex items-center gap-1 rounded-md border border-indigo-400/25 bg-indigo-500/10 px-2 py-0.5 text-[11px] font-medium text-indigo-300 hover:bg-indigo-500/20 hover:text-indigo-200 transition-colors cursor-pointer"
                  >
                    <Pencil className="h-2.5 w-2.5" />
                    <span>Stop &amp; Edit prompt</span>
                  </button>
                )}
              </div>
              <div className="flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-indigo-400/80 animate-bounce [animation-delay:-0.25s]" />
                <span className="h-2 w-2 rounded-full bg-indigo-400/60 animate-bounce [animation-delay:-0.12s]" />
                <span className="h-2 w-2 rounded-full bg-teal-400/70 animate-bounce" />
              </div>
            </div>
          </div>
        )}

        {isStopped && !isLoading && !errorMessage && editingMessageId === null && lastUserId && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-500/25 bg-amber-500/10 px-4 py-3 text-sm text-amber-100">
            <div className="flex items-center gap-2.5 min-w-0 flex-1">
              <PauseCircle className="h-4 w-4 shrink-0 text-amber-300" />
              <span className="text-xs sm:text-sm">
                Execution stopped. Edit your prompt to revise and resend, or retry as-is.
              </span>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => onStartEdit(lastUserId)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-400/35 bg-indigo-500/20 px-3 py-1.5 text-xs font-medium text-indigo-100 hover:bg-indigo-500/30 transition-colors cursor-pointer"
              >
                <Pencil className="h-3 w-3" />
                <span>Edit prompt</span>
              </button>
              {canRetry && (
                <button
                  type="button"
                  onClick={onRetry}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-amber-400/30 bg-amber-500/15 px-3 py-1.5 text-xs font-medium text-amber-100 hover:bg-amber-500/25 transition-colors cursor-pointer"
                >
                  <RefreshCw className="h-3 w-3" />
                  <span>Retry</span>
                </button>
              )}
              {onDismissStopped && (
                <button
                  type="button"
                  onClick={onDismissStopped}
                  aria-label="Dismiss stopped notice"
                  className="rounded-lg p-1.5 text-amber-200/70 hover:bg-amber-500/15 hover:text-amber-100 cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>
        )}

        {errorMessage && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">
            <div className="flex items-start gap-2.5 min-w-0 flex-1">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
              <span className="break-words">{errorMessage}</span>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              {canRetry && lastUserId && (
                <button
                  type="button"
                  onClick={() => onStartEdit(lastUserId)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-400/30 bg-indigo-500/15 px-3 py-1.5 text-xs font-medium text-indigo-100 hover:bg-indigo-500/25 transition-colors cursor-pointer"
                >
                  <Pencil className="h-3 w-3" />
                  <span>Edit</span>
                </button>
              )}
              {canRetry && (
                <button
                  type="button"
                  onClick={onRetry}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-rose-400/30 bg-rose-500/15 px-3 py-1.5 text-xs font-medium text-rose-100 hover:bg-rose-500/25 transition-colors cursor-pointer"
                >
                  <RefreshCw className="h-3 w-3" />
                  <span>Retry</span>
                </button>
              )}
              <button
                type="button"
                onClick={onDismissError}
                aria-label="Dismiss error"
                className="rounded-lg p-1.5 text-rose-300/70 hover:bg-rose-500/15 hover:text-rose-100 cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        )}

        <div ref={bottomRef} className="h-2" />
      </div>
    </div>
  );
}
