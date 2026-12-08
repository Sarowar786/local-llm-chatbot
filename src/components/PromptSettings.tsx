"use client";

import { useEffect, useState } from "react";
import { Check, RotateCcw, Sparkles, Trash2 } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import {
  DEFAULT_SYSTEM_PROMPT_CONFIG,
  SYSTEM_PROMPT_PRESETS,
} from "@/lib/prompts";
import { MAX_CONTEXT_MESSAGES } from "@/lib/chat-storage";
import type { SystemPromptConfig, SystemPromptPresetId } from "@/types/chat";
import { cn } from "@/lib/utils";

interface PromptSettingsProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  config: SystemPromptConfig;
  onSave: (nextConfig: SystemPromptConfig) => void;
  onClearHistory: () => void;
  conversationCount: number;
}

export function PromptSettings({
  open,
  onOpenChange,
  config,
  onSave,
  onClearHistory,
  conversationCount,
}: PromptSettingsProps) {
  const [selectedPreset, setSelectedPreset] = useState<SystemPromptPresetId>(
    config.activePresetId
  );
  const [promptDraft, setPromptDraft] = useState<string>(config.customPrompt);
  const [confirmClear, setConfirmClear] = useState(false);

  useEffect(() => {
    if (open) {
      setSelectedPreset(config.activePresetId);
      setPromptDraft(
        config.activePresetId === "custom"
          ? config.customPrompt
          : SYSTEM_PROMPT_PRESETS.find((p) => p.id === config.activePresetId)?.prompt ??
              config.customPrompt
      );
      setConfirmClear(false);
    }
  }, [open, config]);

  const handleSelectPreset = (presetId: SystemPromptPresetId) => {
    setSelectedPreset(presetId);
    if (presetId !== "custom") {
      const preset = SYSTEM_PROMPT_PRESETS.find((p) => p.id === presetId);
      if (preset) {
        setPromptDraft(preset.prompt);
      }
    }
  };

  const handleDraftChange = (value: string) => {
    setPromptDraft(value);
    const matchingPreset = SYSTEM_PROMPT_PRESETS.find(
      (preset) => preset.prompt.trim() === value.trim()
    );
    if (matchingPreset) {
      setSelectedPreset(matchingPreset.id);
    } else {
      setSelectedPreset("custom");
    }
  };

  const handleSave = () => {
    onSave({
      activePresetId: selectedPreset,
      customPrompt: promptDraft.trim() || DEFAULT_SYSTEM_PROMPT_CONFIG.customPrompt,
    });
    onOpenChange(false);
  };

  const handleResetDefault = () => {
    setSelectedPreset(DEFAULT_SYSTEM_PROMPT_CONFIG.activePresetId);
    setPromptDraft(DEFAULT_SYSTEM_PROMPT_CONFIG.customPrompt);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="border-white/[0.09] bg-[#121722] text-slate-100 sm:max-w-xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-base font-semibold text-white">
            <Sparkles className="h-4 w-4 text-indigo-400" />
            <span>System Prompt &amp; Workspace Settings</span>
          </DialogTitle>
          <DialogDescription className="text-xs text-slate-400">
            Choose a preset or customize the instructions sent with every local Gemma 3 1B request.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-1">
          {/* Presets */}
          <div className="space-y-2">
            <label className="text-xs font-medium uppercase tracking-wider text-slate-400">
              Prompt Presets
            </label>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              {SYSTEM_PROMPT_PRESETS.map((preset) => {
                const isActive = selectedPreset === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => handleSelectPreset(preset.id)}
                    className={cn(
                      "flex flex-col items-start rounded-xl border p-3 text-left transition-all cursor-pointer",
                      isActive
                        ? "border-indigo-500/60 bg-indigo-500/12 text-white"
                        : "border-white/[0.07] bg-[#161c29] text-slate-300 hover:border-white/[0.14] hover:bg-[#1a2232]"
                    )}
                  >
                    <div className="flex w-full items-center justify-between gap-1">
                      <span className="text-xs font-semibold">{preset.name}</span>
                      {isActive && <Check className="h-3.5 w-3.5 text-indigo-400 shrink-0" />}
                    </div>
                    <span className="mt-1 text-[11px] leading-snug text-slate-400">
                      {preset.description}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Editable System Prompt */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label
                htmlFor="system-prompt-editor"
                className="text-xs font-medium uppercase tracking-wider text-slate-400"
              >
                Active System Instructions{" "}
                {selectedPreset === "custom" && (
                  <span className="ml-1 rounded bg-indigo-500/20 px-1.5 py-0.5 text-[10px] normal-case text-indigo-300">
                    Custom
                  </span>
                )}
              </label>
              <button
                type="button"
                onClick={handleResetDefault}
                className="inline-flex items-center gap-1 text-xs text-slate-400 hover:text-slate-200 transition-colors cursor-pointer"
              >
                <RotateCcw className="h-3 w-3" />
                <span>Reset</span>
              </button>
            </div>
            <textarea
              id="system-prompt-editor"
              rows={4}
              value={promptDraft}
              onChange={(e) => handleDraftChange(e.target.value)}
              placeholder="Enter instructions for your local assistant..."
              className="voxa-scroll w-full rounded-xl border border-white/[0.09] bg-[#0c1018] p-3 text-sm leading-relaxed text-slate-100 placeholder:text-slate-500 focus:border-indigo-400/60 focus:outline-none"
            />
            <p className="text-[11px] text-slate-500">
              Context window keeps the system prompt plus up to {MAX_CONTEXT_MESSAGES} recent messages per conversation.
            </p>
          </div>

          {/* Local Storage / Clear History */}
          <div className="flex items-center justify-between rounded-xl border border-white/[0.07] bg-[#161b26] px-3.5 py-3">
            <div>
              <p className="text-xs font-medium text-slate-200">
                Conversation History ({conversationCount})
              </p>
              <p className="text-[11px] text-slate-400">
                Stored locally in your browser&apos;s localStorage.
              </p>
            </div>
            {confirmClear ? (
              <div className="flex items-center gap-1.5">
                <Button
                  type="button"
                  size="xs"
                  variant="ghost"
                  onClick={() => setConfirmClear(false)}
                  className="text-slate-300 hover:bg-white/[0.06]"
                >
                  Cancel
                </Button>
                <Button
                  type="button"
                  size="xs"
                  variant="destructive"
                  onClick={() => {
                    onClearHistory();
                    setConfirmClear(false);
                    onOpenChange(false);
                  }}
                >
                  Confirm Clear
                </Button>
              </div>
            ) : (
              <Button
                type="button"
                size="xs"
                variant="outline"
                onClick={() => setConfirmClear(true)}
                disabled={conversationCount === 0}
                className="border-rose-500/25 bg-rose-500/10 text-rose-300 hover:bg-rose-500/20 hover:text-rose-200"
              >
                <Trash2 className="h-3 w-3" />
                <span>Clear History</span>
              </Button>
            )}
          </div>
        </div>

        <DialogFooter className="gap-2">
          <Button
            type="button"
            variant="ghost"
            onClick={() => onOpenChange(false)}
            className="text-slate-300 hover:bg-white/[0.06] hover:text-white"
          >
            Cancel
          </Button>
          <Button
            type="button"
            onClick={handleSave}
            className="bg-indigo-500 text-white hover:bg-indigo-400"
          >
            Save Settings
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
