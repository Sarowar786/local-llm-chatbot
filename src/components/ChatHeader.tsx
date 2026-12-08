"use client";

import { Cpu, Menu, PanelLeftOpen, SlidersHorizontal, User, Zap } from "lucide-react";
import { ModelStatus } from "@/components/ModelStatus";
import type { ModelConnectionStatus, SystemPromptPresetId } from "@/types/chat";
import { SYSTEM_PROMPT_PRESETS } from "@/lib/prompts";

interface ChatHeaderProps {
  modelName: string;
  connectionStatus: ModelConnectionStatus;
  connectionDetails?: string;
  connectionLatencyMs?: number;
  onRefreshStatus: () => void;
  totalSessionTokens: number;
  activePresetId: SystemPromptPresetId;
  isSidebarCollapsed: boolean;
  onExpandSidebar: () => void;
  onOpenMobileSidebar: () => void;
  onOpenSettings: () => void;
}

export function ChatHeader({
  modelName,
  connectionStatus,
  connectionDetails,
  connectionLatencyMs,
  onRefreshStatus,
  totalSessionTokens,
  activePresetId,
  isSidebarCollapsed,
  onExpandSidebar,
  onOpenMobileSidebar,
  onOpenSettings,
}: ChatHeaderProps) {
  const activePresetLabel =
    activePresetId === "custom"
      ? "Custom Prompt"
      : SYSTEM_PROMPT_PRESETS.find((p) => p.id === activePresetId)?.name ??
        "General Assistant";

  return (
    <header className="sticky top-0 z-20 flex h-14 shrink-0 items-center justify-between border-b border-white/[0.06] bg-[#10141d]/85 px-3 sm:px-5 backdrop-blur-md">
      <div className="flex items-center gap-2 sm:gap-3 min-w-0">
        {/* Mobile sidebar trigger */}
        <button
          type="button"
          onClick={onOpenMobileSidebar}
          aria-label="Open navigation drawer"
          className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-white/[0.06] hover:text-slate-100 transition-colors lg:hidden cursor-pointer"
        >
          <Menu className="h-4 w-4" />
        </button>

        {/* Desktop sidebar expand trigger when collapsed */}
        {isSidebarCollapsed && (
          <button
            type="button"
            onClick={onExpandSidebar}
            aria-label="Expand sidebar"
            title="Expand sidebar"
            className="hidden lg:inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-white/[0.06] hover:text-slate-100 transition-colors cursor-pointer"
          >
            <PanelLeftOpen className="h-4 w-4" />
          </button>
        )}

        {/* Model Badge */}
        <div className="flex items-center gap-2 rounded-lg border border-white/[0.07] bg-[#161b26] px-2.5 py-1">
          <Cpu className="h-3.5 w-3.5 text-indigo-400 shrink-0" />
          <span className="text-xs sm:text-sm font-medium text-slate-100 truncate">
            {modelName}
          </span>
        </div>

        <ModelStatus
          status={connectionStatus}
          details={connectionDetails}
          latencyMs={connectionLatencyMs}
          onRefresh={onRefreshStatus}
        />
      </div>

      <div className="flex items-center gap-2">
        {/* Active System Prompt pill */}
        <button
          type="button"
          onClick={onOpenSettings}
          title="Configure system prompt"
          className="hidden md:inline-flex items-center gap-1.5 rounded-lg border border-white/[0.07] bg-white/[0.03] px-2.5 py-1 text-xs text-slate-300 hover:bg-white/[0.07] hover:text-white transition-colors cursor-pointer"
        >
          <SlidersHorizontal className="h-3 w-3 text-indigo-400" />
          <span>{activePresetLabel}</span>
        </button>

        {/* Token Usage Indicator */}
        <div
          title="Tokens used in the current conversation (reported by llama.cpp)"
          className="hidden sm:inline-flex items-center gap-1.5 rounded-lg border border-white/[0.06] bg-[#161b26]/80 px-2.5 py-1 text-xs text-slate-400 tabular-nums"
        >
          <Zap className="h-3 w-3 text-teal-400" />
          <span>{totalSessionTokens.toLocaleString()} tok</span>
        </div>

        {/* User / Settings Icon */}
        <button
          type="button"
          onClick={onOpenSettings}
          aria-label="Open settings and profile"
          title="Settings & System Prompt"
          className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/[0.1] bg-gradient-to-br from-indigo-500/20 to-teal-500/20 text-slate-200 hover:border-indigo-400/40 hover:text-white transition-all cursor-pointer"
        >
          <User className="h-4 w-4" />
        </button>
      </div>
    </header>
  );
}
