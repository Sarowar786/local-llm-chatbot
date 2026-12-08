"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import {
  ArrowUp,
  Check,
  Copy,
  Pencil,
  RotateCcw,
  Sparkles,
  ThumbsDown,
  ThumbsUp,
  X,
} from "lucide-react";
import type { ChatMessage as ChatMessageType, FeedbackVote } from "@/types/chat";
import { cn } from "@/lib/utils";

interface ChatMessageProps {
  message: ChatMessageType;
  isLastAssistant: boolean;
  isLastUser?: boolean;
  isGenerating: boolean;
  isStopped?: boolean;
  isEditing?: boolean;
  onStartEdit?: (messageId: string) => void;
  onCancelEdit?: () => void;
  onSaveEdit?: (messageId: string, newContent: string) => void;
  onFeedback: (messageId: string, vote: FeedbackVote) => void;
  onRegenerate: (messageId: string) => void;
}

function CodeBlock({
  language,
  code,
}: {
  language?: string;
  code: string;
}) {
  const [copied, setCopied] = useState(false);

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard API may fail in restricted contexts
    }
  };

  return (
    <div className="my-3 overflow-hidden rounded-xl border border-white/[0.08] bg-[#0a0d14]">
      <div className="flex items-center justify-between border-b border-white/[0.06] bg-white/[0.03] px-3.5 py-1.5">
        <span className="font-mono text-[11px] uppercase tracking-wider text-slate-400">
          {language || "code"}
        </span>
        <button
          type="button"
          onClick={handleCopyCode}
          className="inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] text-slate-400 hover:bg-white/[0.06] hover:text-slate-100 transition-colors cursor-pointer"
        >
          {copied ? (
            <>
              <Check className="h-3 w-3 text-emerald-400" />
              <span className="text-emerald-300">Copied</span>
            </>
          ) : (
            <>
              <Copy className="h-3 w-3" />
              <span>Copy</span>
            </>
          )}
        </button>
      </div>
      <div className="voxa-scroll overflow-x-auto p-3.5">
        <pre className="m-0 font-mono text-[13px] leading-relaxed text-slate-200">
          <code>{code}</code>
        </pre>
      </div>
    </div>
  );
}

function extractTextContent(node: ReactNode): string {
  if (typeof node === "string") return node;
  if (typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(extractTextContent).join("");
  if (node && typeof node === "object" && "props" in node) {
    const props = node.props as { children?: ReactNode };
    return extractTextContent(props.children);
  }
  return "";
}

function formatDuration(ms: number): string {
  if (ms < 1000) return `${ms}ms`;
  return `${(ms / 1000).toFixed(2)}s`;
}

function UserMessageEditor({
  initialContent,
  onCancel,
  onSave,
}: {
  initialContent: string;
  onCancel: () => void;
  onSave: (newContent: string) => void;
}) {
  const [draft, setDraft] = useState(initialContent);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = textareaRef.current;
    if (el) {
      el.focus();
      const len = el.value.length;
      el.setSelectionRange(len, len);
    }
    containerRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, []);

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    const nextHeight = Math.min(Math.max(el.scrollHeight, 52), 240);
    el.style.height = `${nextHeight}px`;
  }, [draft]);

  const canSave = draft.trim().length > 0;

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Escape") {
      e.preventDefault();
      onCancel();
      return;
    }
    if (e.key === "Enter" && !e.shiftKey) {
      if (e.nativeEvent.isComposing) return;
      e.preventDefault();
      if (canSave) {
        onSave(draft);
      }
    }
  };

  return (
    <div ref={containerRef} className="flex w-full justify-end">
      <div className="w-full max-w-[92%] sm:max-w-[82%] rounded-2xl border border-indigo-400/50 bg-[#161b26] p-3 shadow-[0_8px_28px_rgba(0,0,0,0.38)]">
        <textarea
          ref={textareaRef}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={handleKeyDown}
          rows={2}
          aria-label="Edit prompt"
          placeholder="Edit your prompt..."
          className="voxa-scroll max-h-[240px] min-h-[52px] w-full resize-none bg-transparent px-1.5 py-1 text-sm sm:text-[15px] leading-relaxed text-slate-100 placeholder:text-slate-500 focus:outline-none"
        />

        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.07] pt-2.5">
          <span className="text-[11px] text-slate-500">
            Enter to resend · Shift+Enter for new line · Esc to cancel
          </span>
          <div className="flex items-center gap-1.5 ml-auto">
            <button
              type="button"
              onClick={onCancel}
              className="inline-flex h-8 items-center gap-1 rounded-lg border border-white/[0.08] bg-white/[0.04] px-2.5 text-xs font-medium text-slate-300 hover:bg-white/[0.08] hover:text-white transition-colors cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
              <span>Cancel</span>
            </button>
            <button
              type="button"
              disabled={!canSave}
              onClick={() => onSave(draft)}
              className={cn(
                "inline-flex h-8 items-center gap-1.5 rounded-lg px-3 text-xs font-medium transition-all",
                canSave
                  ? "bg-indigo-500 text-white shadow-[0_0_16px_rgba(99,102,241,0.3)] hover:bg-indigo-400 cursor-pointer"
                  : "bg-white/[0.06] text-slate-500 cursor-not-allowed"
              )}
            >
              <ArrowUp className="h-3.5 w-3.5 stroke-[2.25]" />
              <span>Save &amp; Resend</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export function ChatMessage({
  message,
  isLastAssistant,
  isLastUser = false,
  isGenerating,
  isStopped = false,
  isEditing = false,
  onStartEdit,
  onCancelEdit,
  onSaveEdit,
  onFeedback,
  onRegenerate,
}: ChatMessageProps) {
  const [copied, setCopied] = useState(false);

  const handleCopyMessage = async () => {
    try {
      await navigator.clipboard.writeText(message.content);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failures
    }
  };

  if (message.role === "user") {
    if (isEditing && onCancelEdit && onSaveEdit) {
      return (
        <UserMessageEditor
          initialContent={message.content}
          onCancel={onCancelEdit}
          onSave={(newContent) => onSaveEdit(message.id, newContent)}
        />
      );
    }

    const alwaysShowEdit = (isGenerating && isLastUser) || isStopped;

    return (
      <div className="group flex w-full items-center justify-end gap-2">
        {onStartEdit && (
          <button
            type="button"
            onClick={() => onStartEdit(message.id)}
            title={
              isGenerating && isLastUser
                ? "Stop execution and edit prompt"
                : "Edit prompt"
            }
            aria-label={
              isGenerating && isLastUser
                ? "Stop execution and edit prompt"
                : "Edit prompt"
            }
            className={cn(
              "inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-white/[0.06] bg-[#161b26]/90 text-slate-400 hover:border-indigo-400/40 hover:bg-indigo-500/15 hover:text-indigo-200 transition-all cursor-pointer",
              alwaysShowEdit
                ? "opacity-100"
                : "opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 focus-visible:opacity-100"
            )}
          >
            <Pencil className="h-3.5 w-3.5" />
          </button>
        )}

        <div className="max-w-[85%] sm:max-w-[75%] rounded-2xl rounded-br-sm border border-white/[0.08] bg-[#1b2231] px-4 py-3 text-sm sm:text-[15px] leading-relaxed text-slate-100 shadow-sm">
          <p className="whitespace-pre-wrap break-words">{message.content}</p>
        </div>
      </div>
    );
  }

  const toggleVote = (target: "up" | "down") => {
    const nextVote: FeedbackVote = message.feedback === target ? null : target;
    onFeedback(message.id, nextVote);
  };

  const metrics = message.metrics;

  return (
    <div className="group flex w-full items-start gap-3 sm:gap-3.5 min-w-0">
      {/* Assistant Avatar */}
      <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-indigo-400/25 bg-gradient-to-br from-indigo-500/20 to-teal-500/15 text-indigo-300 shadow-[0_0_12px_rgba(99,102,241,0.18)]">
        <Sparkles className="h-3.5 w-3.5" />
      </div>

      {/* Assistant Content (no oversized bubble) */}
      <div className="min-w-0 flex-1 space-y-2">
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold tracking-wide text-slate-200">
            Cypher
          </span>
          <span className="rounded-md bg-white/[0.04] px-1.5 py-0.5 text-[10px] font-medium text-slate-400">
            Gemma 3 1B
          </span>
        </div>

        <div className="voxa-prose min-w-0">
          <ReactMarkdown
            remarkPlugins={[remarkGfm]}
            components={{
              pre({ children }) {
                const childArray = Array.isArray(children) ? children : [children];
                const firstChild = childArray[0] as
                  | { props?: { className?: string; children?: ReactNode } }
                  | undefined;
                const className = firstChild?.props?.className ?? "";
                const langMatch = /language-([\w-]+)/.exec(className);
                const rawCode = extractTextContent(
                  firstChild?.props?.children ?? children
                ).replace(/\n$/, "");

                return <CodeBlock language={langMatch?.[1]} code={rawCode} />;
              },
              code({ className, children, ...props }) {
                const isBlock = Boolean(className && className.includes("language-"));
                if (isBlock) {
                  return (
                    <code className={className} {...props}>
                      {children}
                    </code>
                  );
                }
                return (
                  <code
                    className="rounded-md border border-white/[0.07] bg-[#19202e] px-1.5 py-0.5 font-mono text-[0.84em] text-indigo-200"
                    {...props}
                  >
                    {children}
                  </code>
                );
              },
              a({ href, children }) {
                return (
                  <a
                    href={href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-indigo-400 underline underline-offset-4 hover:text-indigo-300"
                  >
                    {children}
                  </a>
                );
              },
            }}
          >
            {message.content}
          </ReactMarkdown>
        </div>

        {/* Actions + Performance Metadata */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={handleCopyMessage}
              title="Copy response"
              aria-label="Copy response"
              className="inline-flex h-7 items-center gap-1 rounded-lg px-2 text-xs text-slate-400 hover:bg-white/[0.06] hover:text-slate-100 transition-colors cursor-pointer"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-400" />
                  <span className="text-emerald-300">Copied</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Copy</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => toggleVote("up")}
              title="Helpful response"
              aria-label="Thumbs up"
              className={cn(
                "inline-flex h-7 w-7 items-center justify-center rounded-lg transition-colors cursor-pointer",
                message.feedback === "up"
                  ? "bg-emerald-500/15 text-emerald-300"
                  : "text-slate-400 hover:bg-white/[0.06] hover:text-slate-100"
              )}
            >
              <ThumbsUp className="h-3.5 w-3.5" />
            </button>

            <button
              type="button"
              onClick={() => toggleVote("down")}
              title="Unhelpful response"
              aria-label="Thumbs down"
              className={cn(
                "inline-flex h-7 w-7 items-center justify-center rounded-lg transition-colors cursor-pointer",
                message.feedback === "down"
                  ? "bg-rose-500/15 text-rose-300"
                  : "text-slate-400 hover:bg-white/[0.06] hover:text-slate-100"
              )}
            >
              <ThumbsDown className="h-3.5 w-3.5" />
            </button>

            {isLastAssistant && (
              <button
                type="button"
                onClick={() => onRegenerate(message.id)}
                disabled={isGenerating}
                title="Regenerate response"
                aria-label="Regenerate response"
                className="inline-flex h-7 items-center gap-1 rounded-lg px-2 text-xs text-slate-400 hover:bg-white/[0.06] hover:text-slate-100 disabled:opacity-40 transition-colors cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Regenerate</span>
              </button>
            )}
          </div>

          {metrics && (
            <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500 tabular-nums">
              <span>{formatDuration(metrics.durationMs)}</span>
              {metrics.tokensPerSecond !== undefined && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>{metrics.tokensPerSecond} tok/s</span>
                </>
              )}
              {(metrics.promptTokens !== undefined ||
                metrics.completionTokens !== undefined) && (
                <>
                  <span aria-hidden="true">·</span>
                  <span
                    title={`Prompt: ${metrics.promptTokens ?? "?"} | Completion: ${metrics.completionTokens ?? "?"}`}
                  >
                    {metrics.completionTokens ?? metrics.totalTokens ?? 0} tok
                  </span>
                </>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
