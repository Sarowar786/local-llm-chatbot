"use client";

import {
  ArrowLeft,
  ArrowUpRight,
  FolderKanban,
  LayoutTemplate,
  ShieldCheck,
  Users,
} from "lucide-react";
import { PROMPT_TEMPLATES } from "@/lib/prompts";
import type { Conversation, NavSection } from "@/types/chat";

interface WorkspaceViewsProps {
  section: Exclude<NavSection, "chats" | "settings">;
  conversations: Conversation[];
  onBackToChats: () => void;
  onUseTemplate: (prompt: string) => void;
  onSelectConversation: (id: string) => void;
}

export function WorkspaceViews({
  section,
  conversations,
  onBackToChats,
  onUseTemplate,
  onSelectConversation,
}: WorkspaceViewsProps) {
  const totalMessages = conversations.reduce(
    (sum, conv) => sum + conv.messages.length,
    0
  );

  if (section === "templates") {
    return (
      <div className="voxa-scroll flex-1 overflow-y-auto px-4 sm:px-8 py-8">
        <div className="mx-auto max-w-4xl space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="inline-flex items-center gap-2 text-xs font-medium text-indigo-400">
                <LayoutTemplate className="h-3.5 w-3.5" />
                <span>Prompt Library</span>
              </div>
              <h1 className="mt-1 text-2xl font-semibold text-white">
                Starter Templates
              </h1>
              <p className="mt-1 text-sm text-slate-400">
                Pick a structured prompt to launch a new local Gemma 3 1B session.
              </p>
            </div>
            <button
              type="button"
              onClick={onBackToChats}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/[0.08] bg-[#161b26] px-3.5 py-2 text-xs font-medium text-slate-200 hover:bg-[#1c2333] transition-colors cursor-pointer"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Back to Chats</span>
            </button>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {PROMPT_TEMPLATES.map((template) => (
              <button
                key={template.id}
                type="button"
                onClick={() => onUseTemplate(template.prompt)}
                className="group flex flex-col justify-between rounded-2xl border border-white/[0.07] bg-[#151a25] p-5 text-left transition-all hover:border-indigo-400/40 hover:bg-[#19202e] cursor-pointer"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="rounded-md bg-indigo-500/15 px-2 py-0.5 text-[11px] font-medium text-indigo-300">
                      {template.category}
                    </span>
                    <ArrowUpRight className="h-4 w-4 text-slate-500 group-hover:text-indigo-300" />
                  </div>
                  <h2 className="mt-3 text-base font-medium text-white">
                    {template.title}
                  </h2>
                  <p className="mt-1 text-xs leading-relaxed text-slate-400">
                    {template.description}
                  </p>
                </div>
                <p className="mt-4 truncate font-mono text-[11px] text-slate-500">
                  {template.prompt}
                </p>
              </button>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (section === "projects") {
    const activeChats = conversations.filter((c) => c.messages.length > 0);
    return (
      <div className="voxa-scroll flex-1 overflow-y-auto px-4 sm:px-8 py-8">
        <div className="mx-auto max-w-4xl space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="inline-flex items-center gap-2 text-xs font-medium text-indigo-400">
                <FolderKanban className="h-3.5 w-3.5" />
                <span>Workspace</span>
              </div>
              <h1 className="mt-1 text-2xl font-semibold text-white">
                My Projects
              </h1>
              <p className="mt-1 text-sm text-slate-400">
                Quick overview of your active local threads and saved sessions.
              </p>
            </div>
            <button
              type="button"
              onClick={onBackToChats}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/[0.08] bg-[#161b26] px-3.5 py-2 text-xs font-medium text-slate-200 hover:bg-[#1c2333] transition-colors cursor-pointer"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Back to Chats</span>
            </button>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="rounded-2xl border border-white/[0.07] bg-[#151a25] p-4">
              <p className="text-xs text-slate-400">Saved Conversations</p>
              <p className="mt-1 text-2xl font-semibold text-white tabular-nums">
                {conversations.length}
              </p>
            </div>
            <div className="rounded-2xl border border-white/[0.07] bg-[#151a25] p-4">
              <p className="text-xs text-slate-400">Total Messages</p>
              <p className="mt-1 text-2xl font-semibold text-white tabular-nums">
                {totalMessages}
              </p>
            </div>
            <div className="rounded-2xl border border-white/[0.07] bg-[#151a25] p-4">
              <p className="text-xs text-slate-400">Inference Engine</p>
              <p className="mt-1 text-lg font-semibold text-teal-300">
                llama.cpp (Local)
              </p>
            </div>
          </div>

          <div className="space-y-2.5">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Recent Threads
            </h2>
            {activeChats.length === 0 ? (
              <div className="rounded-2xl border border-white/[0.07] bg-[#151a25] p-6 text-sm text-slate-400">
                No active threads yet. Start a conversation in Chats to see it here.
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {activeChats.map((conv) => (
                  <button
                    key={conv.id}
                    type="button"
                    onClick={() => onSelectConversation(conv.id)}
                    className="flex items-center justify-between rounded-xl border border-white/[0.07] bg-[#151a25] px-4 py-3 text-left hover:border-indigo-400/35 hover:bg-[#19202e] transition-colors cursor-pointer"
                  >
                    <div className="min-w-0 pr-3">
                      <p className="truncate text-sm font-medium text-white">
                        {conv.title}
                      </p>
                      <p className="mt-0.5 text-xs text-slate-400">
                        {conv.messages.length} messages
                      </p>
                    </div>
                    <ArrowUpRight className="h-4 w-4 shrink-0 text-slate-500" />
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="voxa-scroll flex-1 overflow-y-auto px-4 sm:px-8 py-8">
      <div className="mx-auto max-w-3xl space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-2 text-xs font-medium text-indigo-400">
              <Users className="h-3.5 w-3.5" />
              <span>Collaboration</span>
            </div>
            <h1 className="mt-1 text-2xl font-semibold text-white">Teams</h1>
            <p className="mt-1 text-sm text-slate-400">
              Local-first privacy mode — no cloud accounts or external sync enabled.
            </p>
          </div>
          <button
            type="button"
            onClick={onBackToChats}
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/[0.08] bg-[#161b26] px-3.5 py-2 text-xs font-medium text-slate-200 hover:bg-[#1c2333] transition-colors cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to Chats</span>
          </button>
        </div>

        <div className="rounded-2xl border border-white/[0.07] bg-[#151a25] p-6 space-y-3">
          <div className="flex items-center gap-2.5 text-emerald-300">
            <ShieldCheck className="h-5 w-5" />
            <h2 className="text-base font-medium text-white">
              Single-User Local Privacy Active
            </h2>
          </div>
          <p className="text-sm leading-relaxed text-slate-400">
            All inference requests run directly against your local llama.cpp server with Gemma 3 1B, and conversations are persisted only in this browser&apos;s localStorage.
          </p>
        </div>
      </div>
    </div>
  );
}
