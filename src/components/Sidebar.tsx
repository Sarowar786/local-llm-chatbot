"use client";

import { useState } from "react";
import {
  Bot,
  FolderKanban,
  LayoutTemplate,
  MessageSquare,
  MoreHorizontal,
  PanelLeftClose,
  Pencil,
  Search,
  Settings,
  SlidersHorizontal,
  SquarePen,
  Trash2,
  Users,
  X,
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { Conversation, NavSection } from "@/types/chat";
import { cn } from "@/lib/utils";

interface SidebarProps {
  conversations: Conversation[];
  activeConversationId: string;
  activeNav: NavSection;
  isCollapsed: boolean;
  isMobileOpen: boolean;
  onCloseMobile: () => void;
  onCollapseToggle: () => void;
  onSelectNav: (nav: NavSection) => void;
  onNewChat: () => void;
  onSelectConversation: (id: string) => void;
  onRenameConversation: (id: string, title: string) => void;
  onDeleteConversation: (id: string) => void;
  onOpenSettings: () => void;
}

const NAV_ITEMS: Array<{
  id: NavSection;
  label: string;
  icon: typeof MessageSquare;
}> = [
  { id: "projects", label: "My Projects", icon: FolderKanban },
  { id: "chats", label: "Chats", icon: MessageSquare },
  { id: "templates", label: "Templates", icon: LayoutTemplate },
  { id: "settings", label: "Settings", icon: SlidersHorizontal },
  { id: "teams", label: "Teams", icon: Users },
];

export function Sidebar({
  conversations,
  activeConversationId,
  activeNav,
  isCollapsed,
  isMobileOpen,
  onCloseMobile,
  onCollapseToggle,
  onSelectNav,
  onNewChat,
  onSelectConversation,
  onRenameConversation,
  onDeleteConversation,
  onOpenSettings,
}: SidebarProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingTitle, setEditingTitle] = useState("");

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const filteredConversations = normalizedQuery
    ? conversations.filter((conv) =>
        conv.title.toLowerCase().includes(normalizedQuery)
      )
    : conversations;

  const startRename = (conv: Conversation) => {
    setEditingId(conv.id);
    setEditingTitle(conv.title);
  };

  const commitRename = (id: string) => {
    const trimmed = editingTitle.trim();
    if (trimmed.length > 0) {
      onRenameConversation(id, trimmed);
    }
    setEditingId(null);
    setEditingTitle("");
  };

  const handleNavClick = (navId: NavSection) => {
    if (navId === "settings") {
      onOpenSettings();
      onCloseMobile();
      return;
    }
    onSelectNav(navId);
    onCloseMobile();
  };

  const sidebarContent = (
    <aside className="flex h-full w-[256px] shrink-0 flex-col border-r border-white/[0.06] bg-[#090b10] text-slate-200 select-none">
      {/* Header: VOXA brand + New Chat + Collapse */}
      <div className="flex h-14 shrink-0 items-center justify-between px-3.5 border-b border-white/[0.05]">
        <div className="flex items-center gap-2.5">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-indigo-500 to-teal-400 shadow-[0_0_16px_rgba(99,102,241,0.4)]">
            <svg
              viewBox="0 0 24 24"
              fill="none"
              className="h-4 w-4 text-white"
              aria-hidden="true"
            >
              <path
                d="M5 6.5L12 18.5L19 6.5"
                stroke="currentColor"
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <circle cx="12" cy="7" r="1.75" fill="currentColor" />
            </svg>
          </div>
          <span className="text-[15px] font-bold tracking-[0.12em] text-white">
            Cypher
          </span>
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => {
              onNewChat();
              onCloseMobile();
            }}
            title="New Chat"
            aria-label="New Chat"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-white/[0.07] hover:text-white transition-colors cursor-pointer"
          >
            <SquarePen className="h-4 w-4" />
          </button>

          {/* Collapse on desktop */}
          <button
            type="button"
            onClick={onCollapseToggle}
            title="Collapse sidebar"
            aria-label="Collapse sidebar"
            className="hidden lg:inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-white/[0.07] hover:text-white transition-colors cursor-pointer"
          >
            <PanelLeftClose className="h-4 w-4" />
          </button>

          {/* Close drawer on mobile */}
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close sidebar"
            className="inline-flex lg:hidden h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-white/[0.07] hover:text-white transition-colors cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Search */}
      <div className="px-3 pt-3 pb-2">
        <div className="relative flex items-center">
          <Search className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-slate-500" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search chats..."
            aria-label="Search conversations"
            className="h-8 w-full rounded-lg border border-white/[0.07] bg-[#11151f] pl-8 pr-7 text-xs text-slate-200 placeholder:text-slate-500 focus:border-indigo-400/50 focus:outline-none transition-colors"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              aria-label="Clear search"
              className="absolute right-2 rounded p-0.5 text-slate-500 hover:text-slate-200 cursor-pointer"
            >
              <X className="h-3 w-3" />
            </button>
          )}
        </div>
      </div>

      {/* Navigation */}
      <nav aria-label="Primary navigation" className="space-y-0.5 px-2.5 py-1.5">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeNav === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleNavClick(item.id)}
              className={cn(
                "flex w-full items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-[13px] font-medium transition-colors cursor-pointer",
                isActive
                  ? "bg-white/[0.08] text-white"
                  : "text-slate-400 hover:bg-white/[0.04] hover:text-slate-200"
              )}
            >
              <Icon
                className={cn(
                  "h-4 w-4 shrink-0",
                  isActive ? "text-indigo-400" : "text-slate-500"
                )}
              />
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}
      </nav>

      <div className="mx-3 my-2 border-t border-white/[0.05]" />

      {/* Chat History */}
      <div className="flex items-center justify-between px-3.5 pb-1.5">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
          Chat History
        </span>
        <span className="text-[11px] text-slate-600 tabular-nums">
          {filteredConversations.length}
        </span>
      </div>

      <div className="voxa-scroll flex-1 space-y-0.5 overflow-y-auto px-2.5 pb-3">
        {filteredConversations.length === 0 ? (
          <div className="px-2.5 py-6 text-center text-xs text-slate-500">
            {normalizedQuery
              ? "No matching conversations."
              : "No conversations yet."}
          </div>
        ) : (
          filteredConversations.map((conv) => {
            const isSelected =
              conv.id === activeConversationId && activeNav === "chats";
            const isEditing = editingId === conv.id;

            return (
              <div
                key={conv.id}
                className={cn(
                  "group relative flex items-center rounded-lg transition-colors",
                  isSelected
                    ? "bg-white/[0.08] text-white"
                    : "text-slate-400 hover:bg-white/[0.04] hover:text-slate-200"
                )}
              >
                {isEditing ? (
                  <input
                    type="text"
                    autoFocus
                    value={editingTitle}
                    onChange={(e) => setEditingTitle(e.target.value)}
                    onBlur={() => commitRename(conv.id)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        commitRename(conv.id);
                      } else if (e.key === "Escape") {
                        setEditingId(null);
                        setEditingTitle("");
                      }
                    }}
                    className="mx-1.5 my-1 h-7 w-full rounded-md border border-indigo-400/50 bg-[#121722] px-2 text-xs text-white focus:outline-none"
                  />
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        onSelectConversation(conv.id);
                        onCloseMobile();
                      }}
                      title={conv.title}
                      className="flex min-w-0 flex-1 items-center gap-2 px-2.5 py-2 text-left text-[13px] cursor-pointer"
                    >
                      <span
                        className={cn(
                          "h-1.5 w-1.5 shrink-0 rounded-full transition-colors",
                          isSelected
                            ? "bg-indigo-400"
                            : "bg-slate-700 group-hover:bg-slate-500"
                        )}
                      />
                      <span className="truncate">{conv.title}</span>
                    </button>

                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <button
                          type="button"
                          aria-label={`Options for ${conv.title}`}
                          onClick={(e) => e.stopPropagation()}
                          className={cn(
                            "mr-1 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-slate-400 hover:bg-white/[0.08] hover:text-white transition-opacity cursor-pointer",
                            isSelected
                              ? "opacity-100"
                              : "opacity-0 group-hover:opacity-100 focus:opacity-100"
                          )}
                        >
                          <MoreHorizontal className="h-3.5 w-3.5" />
                        </button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent
                        align="end"
                        className="w-36 border-white/[0.09] bg-[#141924] text-slate-200"
                      >
                        <DropdownMenuItem
                          onClick={() => startRename(conv)}
                          className="cursor-pointer text-xs focus:bg-white/[0.08] focus:text-white"
                        >
                          <Pencil className="h-3.5 w-3.5 text-slate-400" />
                          <span>Rename</span>
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          variant="destructive"
                          onClick={() => onDeleteConversation(conv.id)}
                          className="cursor-pointer text-xs text-rose-400 focus:bg-rose-500/15 focus:text-rose-300"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          <span>Delete</span>
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* Sidebar Footer */}
      <div className="shrink-0 border-t border-white/[0.06] bg-[#07090d] p-3 space-y-2.5">
        <div className="flex items-center gap-2.5 rounded-xl border border-white/[0.06] bg-white/[0.025] px-2.5 py-2">
          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-indigo-500/15 text-indigo-300">
            <Bot className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-semibold text-slate-200">Cypher Local</p>
            <p className="truncate text-[11px] text-slate-500">
              Feel the power of AI
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            onOpenSettings();
            onCloseMobile();
          }}
          className="flex w-full items-center justify-between rounded-lg px-2 py-1.5 text-xs text-slate-400 hover:bg-white/[0.05] hover:text-slate-100 transition-colors cursor-pointer"
        >
          <div className="flex items-center gap-2 min-w-0">
            <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-indigo-500/30 to-teal-500/30 text-[11px] font-semibold text-white">
              L
            </div>
            <span className="truncate font-medium text-slate-300">
              Local Workspace
            </span>
          </div>
          <Settings className="h-3.5 w-3.5 shrink-0 text-slate-500" />
        </button>
      </div>
    </aside>
  );

  return (
    <>
      {/* Desktop Sidebar */}
      <div
        className={cn(
          "hidden lg:block h-full transition-all duration-200 overflow-hidden shrink-0",
          isCollapsed ? "w-0 border-r-0" : "w-[256px]"
        )}
      >
        {sidebarContent}
      </div>

      {/* Mobile Drawer */}
      {isMobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/65 backdrop-blur-xs"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative z-10 h-full">{sidebarContent}</div>
        </div>
      )}
    </>
  );
}
