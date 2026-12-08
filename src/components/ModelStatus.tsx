"use client";

import { RefreshCw } from "lucide-react";
import type { ModelConnectionStatus } from "@/types/chat";
import { cn } from "@/lib/utils";

interface ModelStatusProps {
  status: ModelConnectionStatus;
  details?: string;
  latencyMs?: number;
  onRefresh: () => void;
}

export function ModelStatus({
  status,
  details,
  latencyMs,
  onRefresh,
}: ModelStatusProps) {
  const statusConfig = {
    connected: {
      label: "Connected",
      dotClass: "bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.75)]",
      pillClass:
        "border-emerald-500/20 bg-emerald-500/10 text-emerald-300 hover:bg-emerald-500/15",
    },
    disconnected: {
      label: "Disconnected",
      dotClass: "bg-rose-400 shadow-[0_0_8px_rgba(251,113,133,0.65)]",
      pillClass:
        "border-rose-500/25 bg-rose-500/10 text-rose-300 hover:bg-rose-500/15",
    },
    checking: {
      label: "Checking connection",
      dotClass: "bg-amber-400 animate-pulse",
      pillClass:
        "border-amber-500/20 bg-amber-500/10 text-amber-200 hover:bg-amber-500/15",
    },
  }[status];

  const titleText =
    status === "connected"
      ? `Local llama.cpp ready${latencyMs !== undefined ? ` (${latencyMs}ms)` : ""}. Click to re-check.`
      : status === "disconnected"
        ? `${details ?? "Local llama.cpp server is not running"}. Click to retry.`
        : "Checking local llama.cpp server connection...";

  return (
    <button
      type="button"
      onClick={onRefresh}
      title={titleText}
      aria-label={titleText}
      className={cn(
        "group inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer",
        statusConfig.pillClass
      )}
    >
      <span className={cn("h-1.5 w-1.5 rounded-full shrink-0", statusConfig.dotClass)} />
      <span className="truncate">{statusConfig.label}</span>
      <RefreshCw
        className={cn(
          "h-3 w-3 opacity-60 transition-transform group-hover:opacity-100",
          status === "checking" && "animate-spin"
        )}
      />
    </button>
  );
}
