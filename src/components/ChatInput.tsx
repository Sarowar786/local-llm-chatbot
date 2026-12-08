
"use client";

import { useCallback, useLayoutEffect, useRef } from "react";
import { ArrowUp, Pencil, Square } from "lucide-react";
import { cn } from "@/lib/utils";

interface ChatInputProps {
  value: string;
  onChange: (value: string) => void;
  onSend: () => void;
  onStop: () => void;
  onStopAndEdit?: () => void;
  isLoading: boolean;
  disabled?: boolean;
}

export function ChatInput({
  value,
  onChange,
  onSend,
  onStop,
  onStopAndEdit,
  isLoading,
  disabled = false,
}: ChatInputProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Auto-resize textarea
  useLayoutEffect(() => {
    const textarea = textareaRef.current;
    if (!textarea) return;

    textarea.style.height = "auto";

    const height = Math.min(
      Math.max(textarea.scrollHeight, 44),
      180
    );

    textarea.style.height = `${height}px`;
  }, [value]);

  const canSend =
    value.trim().length > 0 && !isLoading && !disabled;

  const handleSend = useCallback(() => {
    if (!canSend) return;
    onSend();
  }, [canSend, onSend]);

  const handleKeyDown = (
    e: React.KeyboardEvent<HTMLTextAreaElement>
  ) => {
    if (
      e.key !== "Enter" ||
      e.shiftKey ||
      e.nativeEvent.isComposing
    ) {
      return;
    }

    e.preventDefault();
    handleSend();
  };

  return (
    <div className="sticky bottom-0 z-10 w-full bg-gradient-to-t from-[#10141d] via-[#10141d]/95 to-transparent px-3 pb-4 pt-4 sm:px-6">
      <div className="mx-auto max-w-3xl">
        <div
          className={cn(
            "relative flex items-end gap-2 rounded-2xl border bg-[#161b26] p-2.5 shadow-[0_8px_30px_rgba(0,0,0,0.35)] transition-colors",
            isLoading
              ? "border-indigo-500/30"
              : "border-white/[0.09] focus-within:border-indigo-400/50"
          )}
        >
          <textarea
            ref={textareaRef}
            rows={1}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Ask me something..."
            disabled={disabled || isLoading}
            aria-label="Chat message input"
            className="voxa-scroll max-h-[180px] min-h-[44px] w-full resize-none overflow-y-auto bg-transparent px-2.5 py-2.5 text-sm leading-relaxed text-slate-100 placeholder:text-slate-500 focus:outline-none disabled:opacity-50 sm:text-[15px]"
          />

          <div className="flex shrink-0 items-center gap-1.5 pb-1 pr-1">
            {isLoading ? (
              <>
                {onStopAndEdit && (
                  <button
                    type="button"
                    onClick={onStopAndEdit}
                    title="Stop execution and edit prompt"
                    aria-label="Stop execution and edit prompt"
                    className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl border border-indigo-400/30 bg-indigo-500/15 px-3 text-xs font-medium text-indigo-200 transition-colors hover:bg-indigo-500/25"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">
                      Stop &amp; Edit
                    </span>
                    <span className="sm:hidden">Edit</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={onStop}
                  title="Stop generation"
                  aria-label="Stop generation"
                  className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl border border-rose-500/30 bg-rose-500/15 px-3 text-xs font-medium text-rose-200 transition-colors hover:bg-rose-500/25"
                >
                  <Square className="h-3 w-3 fill-current" />
                  <span className="hidden sm:inline">Stop</span>
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={handleSend}
                disabled={!canSend}
                title="Send message (Enter)"
                aria-label="Send message"
                className={cn(
                  "inline-flex h-9 w-9 items-center justify-center rounded-xl transition-all",
                  canSend
                    ? "cursor-pointer bg-indigo-500 text-white shadow-[0_0_20px_rgba(99,102,241,0.35)] hover:bg-indigo-400 active:scale-95"
                    : "cursor-not-allowed bg-white/[0.06] text-slate-500"
                )}
              >
                <ArrowUp className="h-4 w-4 stroke-[2.25]" />
              </button>
            )}
          </div>
        </div>

        <p
          className="mt-2 text-center text-[11px] text-slate-500"
          aria-live="polite"
        >
          {isLoading
            ? "Analyzing locally with Gemma 3 1B… · Use Stop & Edit to revise your prompt"
            : "Local inference via llama.cpp · Press Enter to send, Shift+Enter for new line"}
        </p>
      </div>
    </div>
  );
}
