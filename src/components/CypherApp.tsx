"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Sidebar } from "@/components/Sidebar";
import { ChatHeader } from "@/components/ChatHeader";
import { ChatWindow } from "@/components/ChatWindow";
import { ChatInput } from "@/components/ChatInput";
import { PromptSettings } from "@/components/PromptSettings";
import { WorkspaceViews } from "@/components/WorkspaceViews";
import {
  buildContextWindowMessages,
  clearAllStoredConversations,
  createEmptyConversation,
  deriveConversationTitle,
  generateId,
  loadActiveConversationId,
  loadConversations,
  loadSystemPromptConfig,
  saveActiveConversationId,
  saveConversations,
  saveSystemPromptConfig,
} from "@/lib/chat-storage";
import {
  DEFAULT_SYSTEM_PROMPT_CONFIG,
  resolveEffectiveSystemPrompt,
} from "@/lib/prompts";
import type {
  ChatApiErrorResponse,
  ChatApiSuccessResponse,
  ChatMessage,
  Conversation,
  FeedbackVote,
  HealthCheckResponse,
  ModelConnectionStatus,
  NavSection,
  SystemPromptConfig,
} from "@/types/chat";

interface ConversationErrorState {
  conversationId: string;
  message: string;
}

export function CypherApp() {
  const [isHydrated, setIsHydrated] = useState(false);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeConversationId, setActiveConversationId] = useState<string>("");
  const [input, setInput] = useState("");
  const [activeNav, setActiveNav] = useState<NavSection>("chats");

  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);

  const [promptConfig, setPromptConfig] = useState<SystemPromptConfig>(
    DEFAULT_SYSTEM_PROMPT_CONFIG
  );

  const [modelName, setModelName] = useState("Gemma 3 1B");
  const [connectionStatus, setConnectionStatus] =
    useState<ModelConnectionStatus>("checking");
  const [connectionDetails, setConnectionDetails] = useState<string | undefined>();
  const [connectionLatencyMs, setConnectionLatencyMs] = useState<number | undefined>();

  const [generatingConversationId, setGeneratingConversationId] = useState<
    string | null
  >(null);
  const [stoppedConversationIds, setStoppedConversationIds] = useState<
    Record<string, boolean>
  >({});
  const [editingMessageId, setEditingMessageId] = useState<string | null>(null);
  const [errorState, setErrorState] = useState<ConversationErrorState | null>(null);

  const abortControllerRef = useRef<AbortController | null>(null);
  const activeRequestIdRef = useRef(0);

  const checkHealth = useCallback(async () => {
    setConnectionStatus("checking");
    try {
      const res = await fetch("/api/health", { cache: "no-store" });
      if (!res.ok) {
        setConnectionStatus("disconnected");
        setConnectionDetails("Backend health endpoint returned an error");
        return;
      }
      const data = (await res.json()) as HealthCheckResponse;
      setConnectionStatus(data.status);
      if (data.modelName) {
        setModelName(data.modelName);
      }
      setConnectionDetails(data.details);
      setConnectionLatencyMs(data.latencyMs);
    } catch {
      setConnectionStatus("disconnected");
      setConnectionDetails("Unable to reach Next.js health check");
      setConnectionLatencyMs(undefined);
    }
  }, []);

  // Hydrate conversations and prompt settings from localStorage on mount
  useEffect(() => {
    const storedConversations = loadConversations();
    const storedActiveId = loadActiveConversationId();
    const storedPrompt = loadSystemPromptConfig();

    setPromptConfig(storedPrompt);

    if (storedConversations.length > 0) {
      setConversations(storedConversations);
      const hasMatch = storedConversations.some((c) => c.id === storedActiveId);
      setActiveConversationId(
        hasMatch && storedActiveId ? storedActiveId : storedConversations[0].id
      );
    } else {
      const initial = createEmptyConversation();
      setConversations([initial]);
      setActiveConversationId(initial.id);
    }

    setIsHydrated(true);
  }, []);

  // Persist conversations whenever they change post-hydration
  useEffect(() => {
    if (!isHydrated) return;
    saveConversations(conversations);
  }, [conversations, isHydrated]);

  useEffect(() => {
    if (!isHydrated || !activeConversationId) return;
    saveActiveConversationId(activeConversationId);
  }, [activeConversationId, isHydrated]);

  // Health check on mount + periodic polling
  useEffect(() => {
    void checkHealth();
    const interval = setInterval(() => {
      void checkHealth();
    }, 20_000);
    return () => clearInterval(interval);
  }, [checkHealth]);

  const activeConversation = useMemo(() => {
    return (
      conversations.find((c) => c.id === activeConversationId) ?? conversations[0]
    );
  }, [conversations, activeConversationId]);

  const activeMessages = activeConversation?.messages ?? [];
  const isGeneratingCurrent =
    generatingConversationId !== null &&
    generatingConversationId === activeConversation?.id;

  const totalSessionTokens = useMemo(() => {
    return activeMessages.reduce((sum, msg) => {
      if (msg.role !== "assistant" || !msg.metrics) return sum;
      const tokens =
        msg.metrics.totalTokens ??
        (msg.metrics.promptTokens ?? 0) + (msg.metrics.completionTokens ?? 0);
      return sum + tokens;
    }, 0);
  }, [activeMessages]);

  const clearStoppedFor = useCallback((conversationId: string) => {
    setStoppedConversationIds((prev) => {
      if (!prev[conversationId]) return prev;
      const next = { ...prev };
      delete next[conversationId];
      return next;
    });
  }, []);

  const runCompletion = useCallback(
    async (targetConversationId: string, conversationMessages: ChatMessage[]) => {
      abortControllerRef.current?.abort();
      const controller = new AbortController();
      abortControllerRef.current = controller;
      const requestId = ++activeRequestIdRef.current;

      setGeneratingConversationId(targetConversationId);
      clearStoppedFor(targetConversationId);
      setErrorState(null);

      const contextMessages = buildContextWindowMessages(conversationMessages);
      const effectivePrompt = resolveEffectiveSystemPrompt(promptConfig);

      try {
        const response = await fetch("/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            messages: contextMessages,
            systemPrompt: effectivePrompt,
            temperature: 0.7,
            maxTokens: 512,
          }),
          signal: controller.signal,
        });

        if (controller.signal.aborted || activeRequestIdRef.current !== requestId) {
          return;
        }

        if (!response.ok) {
          let errPayload: ChatApiErrorResponse | null = null;
          try {
            errPayload = (await response.json()) as ChatApiErrorResponse;
          } catch {
            // Non-JSON error response
          }

          if (controller.signal.aborted || activeRequestIdRef.current !== requestId) {
            return;
          }

          const message =
            errPayload?.error ??
            `Local inference request failed (HTTP ${response.status}).`;

          if (
            errPayload?.code === "CONNECTION_REFUSED" ||
            errPayload?.code === "MODEL_UNAVAILABLE" ||
            errPayload?.code === "TIMEOUT"
          ) {
            void checkHealth();
          }

          setErrorState({ conversationId: targetConversationId, message });
          return;
        }

        const data = (await response.json()) as ChatApiSuccessResponse;
        if (controller.signal.aborted || activeRequestIdRef.current !== requestId) {
          return;
        }

        if (!data || typeof data.content !== "string") {
          setErrorState({
            conversationId: targetConversationId,
            message: "Received an invalid response format from the local backend.",
          });
          return;
        }

        const assistantMessage: ChatMessage = {
          id: generateId(),
          role: "assistant",
          content: data.content,
          createdAt: Date.now(),
          feedback: null,
          metrics: data.metrics,
        };

        setConversations((prev) =>
          prev.map((conv) =>
            conv.id === targetConversationId
              ? {
                  ...conv,
                  messages: [...conv.messages, assistantMessage],
                  updatedAt: Date.now(),
                }
              : conv
          )
        );

        setConnectionStatus("connected");
        setConnectionDetails(undefined);
      } catch (err) {
        if (
          controller.signal.aborted ||
          activeRequestIdRef.current !== requestId ||
          (err instanceof Error && err.name === "AbortError")
        ) {
          return;
        }

        void checkHealth();
        setErrorState({
          conversationId: targetConversationId,
          message:
            "Unable to reach the local chat service. Please check that Next.js and llama-server are running.",
        });
      } finally {
        if (activeRequestIdRef.current === requestId) {
          if (abortControllerRef.current === controller) {
            abortControllerRef.current = null;
          }
          setGeneratingConversationId((current) =>
            current === targetConversationId ? null : current
          );
        }
      }
    },
    [promptConfig, checkHealth, clearStoppedFor]
  );

  const sendMessage = useCallback(
    (rawText: string) => {
      if (!activeConversation || generatingConversationId !== null) return;

      const trimmed = rawText.trim();
      if (!trimmed) {
        setErrorState({
          conversationId: activeConversation.id,
          message: "Message cannot be empty.",
        });
        return;
      }

      const userMessage: ChatMessage = {
        id: generateId(),
        role: "user",
        content: trimmed,
        createdAt: Date.now(),
      };

      const targetId = activeConversation.id;
      const updatedMessages = [...activeConversation.messages, userMessage];
      const nextTitle =
        activeConversation.messages.length === 0 &&
        activeConversation.title === "New Chat"
          ? deriveConversationTitle(trimmed)
          : activeConversation.title;

      setConversations((prev) => {
        const mapped = prev.map((conv) =>
          conv.id === targetId
            ? {
                ...conv,
                title: nextTitle,
                messages: updatedMessages,
                updatedAt: Date.now(),
              }
            : conv
        );
        return mapped.sort((a, b) => b.updatedAt - a.updatedAt);
      });

      setInput("");
      setEditingMessageId(null);
      setActiveNav("chats");
      void runCompletion(targetId, updatedMessages);
    },
    [activeConversation, generatingConversationId, runCompletion]
  );

  const handleStopGeneration = useCallback(() => {
    const targetId = generatingConversationId;
    activeRequestIdRef.current += 1;
    abortControllerRef.current?.abort();
    abortControllerRef.current = null;
    setGeneratingConversationId(null);
    if (targetId) {
      setStoppedConversationIds((prev) => ({ ...prev, [targetId]: true }));
    }
  }, [generatingConversationId]);

  const handleStartEditMessage = useCallback(
    (messageId: string) => {
      if (!activeConversation) return;
      if (generatingConversationId !== null) {
        handleStopGeneration();
      }
      setErrorState((prev) =>
        prev?.conversationId === activeConversation.id ? null : prev
      );
      setEditingMessageId(messageId);
    },
    [activeConversation, generatingConversationId, handleStopGeneration]
  );

  const handleStopAndEdit = useCallback(() => {
    if (!activeConversation) return;
    if (generatingConversationId !== null) {
      handleStopGeneration();
    }
    const lastUserMessage = [...activeConversation.messages]
      .reverse()
      .find((msg) => msg.role === "user");
    if (lastUserMessage) {
      setErrorState((prev) =>
        prev?.conversationId === activeConversation.id ? null : prev
      );
      setEditingMessageId(lastUserMessage.id);
    }
  }, [activeConversation, generatingConversationId, handleStopGeneration]);

  const handleCancelEdit = useCallback(() => {
    setEditingMessageId(null);
  }, []);

  const handleSaveEditAndResend = useCallback(
    (messageId: string, rawNewContent: string) => {
      if (!activeConversation) return;

      const trimmed = rawNewContent.trim();
      if (!trimmed) return;

      if (generatingConversationId !== null) {
        handleStopGeneration();
      }

      const targetIndex = activeConversation.messages.findIndex(
        (m) => m.id === messageId
      );
      if (targetIndex === -1) return;

      const targetMessage = activeConversation.messages[targetIndex];
      if (targetMessage.role !== "user") return;

      const targetId = activeConversation.id;
      const updatedMessages = activeConversation.messages
        .slice(0, targetIndex + 1)
        .map((msg, idx) =>
          idx === targetIndex ? { ...msg, content: trimmed } : msg
        );

      const wasFirstPromptAutoTitle =
        targetIndex === 0 &&
        (activeConversation.title === "New Chat" ||
          activeConversation.title ===
            deriveConversationTitle(targetMessage.content));
      const nextTitle = wasFirstPromptAutoTitle
        ? deriveConversationTitle(trimmed)
        : activeConversation.title;

      setConversations((prev) => {
        const mapped = prev.map((conv) =>
          conv.id === targetId
            ? {
                ...conv,
                title: nextTitle,
                messages: updatedMessages,
                updatedAt: Date.now(),
              }
            : conv
        );
        return mapped.sort((a, b) => b.updatedAt - a.updatedAt);
      });

      setEditingMessageId(null);
      clearStoppedFor(targetId);
      setErrorState((prev) => (prev?.conversationId === targetId ? null : prev));
      void runCompletion(targetId, updatedMessages);
    },
    [
      activeConversation,
      generatingConversationId,
      handleStopGeneration,
      clearStoppedFor,
      runCompletion,
    ]
  );

  const handleRetry = useCallback(() => {
    if (!activeConversation || generatingConversationId !== null) return;
    if (activeConversation.messages.length === 0) return;

    const lastMsg =
      activeConversation.messages[activeConversation.messages.length - 1];
    if (lastMsg.role !== "user") return;

    clearStoppedFor(activeConversation.id);
    setEditingMessageId(null);
    void runCompletion(activeConversation.id, activeConversation.messages);
  }, [activeConversation, generatingConversationId, clearStoppedFor, runCompletion]);

  const handleRegenerate = useCallback(
    (assistantMessageId: string) => {
      if (!activeConversation || generatingConversationId !== null) return;

      const targetIndex = activeConversation.messages.findIndex(
        (m) => m.id === assistantMessageId
      );
      if (targetIndex <= 0) return;

      const precedingMessages = activeConversation.messages.slice(0, targetIndex);
      const lastPreceding = precedingMessages[precedingMessages.length - 1];
      if (!lastPreceding || lastPreceding.role !== "user") return;

      setConversations((prev) =>
        prev.map((conv) =>
          conv.id === activeConversation.id
            ? {
                ...conv,
                messages: precedingMessages,
                updatedAt: Date.now(),
              }
            : conv
        )
      );

      setEditingMessageId(null);
      clearStoppedFor(activeConversation.id);
      void runCompletion(activeConversation.id, precedingMessages);
    },
    [activeConversation, generatingConversationId, clearStoppedFor, runCompletion]
  );

  const handleFeedback = useCallback(
    (messageId: string, vote: FeedbackVote) => {
      if (!activeConversation) return;
      setConversations((prev) =>
        prev.map((conv) =>
          conv.id === activeConversation.id
            ? {
                ...conv,
                messages: conv.messages.map((msg) =>
                  msg.id === messageId ? { ...msg, feedback: vote } : msg
                ),
              }
            : conv
        )
      );
    },
    [activeConversation]
  );

  const handleNewChat = useCallback(() => {
    setActiveNav("chats");
    setErrorState(null);
    setEditingMessageId(null);

    if (
      activeConversation &&
      activeConversation.messages.length === 0 &&
      generatingConversationId !== activeConversation.id
    ) {
      return;
    }

    const nextConv = createEmptyConversation();
    setConversations((prev) => [nextConv, ...prev]);
    setActiveConversationId(nextConv.id);
    setInput("");
  }, [activeConversation, generatingConversationId]);

  const handleSelectConversation = useCallback((id: string) => {
    setActiveConversationId(id);
    setEditingMessageId(null);
    setActiveNav("chats");
  }, []);

  const handleRenameConversation = useCallback((id: string, title: string) => {
    setConversations((prev) =>
      prev.map((conv) => (conv.id === id ? { ...conv, title } : conv))
    );
  }, []);

  const handleDeleteConversation = useCallback(
    (id: string) => {
      if (generatingConversationId === id) {
        handleStopGeneration();
      }

      setConversations((prev) => {
        const remaining = prev.filter((conv) => conv.id !== id);
        if (remaining.length === 0) {
          const fresh = createEmptyConversation();
          setActiveConversationId(fresh.id);
          return [fresh];
        }
        if (activeConversationId === id) {
          setActiveConversationId(remaining[0].id);
        }
        return remaining;
      });

      setErrorState((prev) => (prev?.conversationId === id ? null : prev));
      clearStoppedFor(id);
      setEditingMessageId(null);
    },
    [activeConversationId, generatingConversationId, handleStopGeneration, clearStoppedFor]
  );

  const handleClearHistory = useCallback(() => {
    handleStopGeneration();
    clearAllStoredConversations();
    const fresh = createEmptyConversation();
    setConversations([fresh]);
    setActiveConversationId(fresh.id);
    setStoppedConversationIds({});
    setEditingMessageId(null);
    setErrorState(null);
    setActiveNav("chats");
  }, [handleStopGeneration]);

  const handleSavePromptConfig = useCallback((nextConfig: SystemPromptConfig) => {
    setPromptConfig(nextConfig);
    saveSystemPromptConfig(nextConfig);
  }, []);

  const handleUseTemplate = useCallback(
    (templatePrompt: string) => {
      setEditingMessageId(null);
      if (
        activeConversation &&
        activeConversation.messages.length === 0 &&
        generatingConversationId === null
      ) {
        setInput(templatePrompt);
        setActiveNav("chats");
        return;
      }

      const fresh = createEmptyConversation();
      setConversations((prev) => [fresh, ...prev]);
      setActiveConversationId(fresh.id);
      setInput(templatePrompt);
      setActiveNav("chats");
    },
    [activeConversation, generatingConversationId]
  );

  const currentErrorMessage =
    errorState && activeConversation && errorState.conversationId === activeConversation.id
      ? errorState.message
      : null;

  const isStoppedCurrent =
    Boolean(activeConversation && stoppedConversationIds[activeConversation.id]) &&
    !isGeneratingCurrent &&
    activeMessages.length > 0 &&
    activeMessages[activeMessages.length - 1].role === "user";

  const canRetry =
    (currentErrorMessage !== null || isStoppedCurrent) &&
    activeMessages.length > 0 &&
    activeMessages[activeMessages.length - 1].role === "user" &&
    !isGeneratingCurrent;

  return (
    <div className="flex h-dvh w-full overflow-hidden bg-[#10141d] text-slate-100">
      <Sidebar
        conversations={conversations}
        activeConversationId={activeConversation?.id ?? ""}
        activeNav={activeNav}
        isCollapsed={isSidebarCollapsed}
        isMobileOpen={isMobileSidebarOpen}
        onCloseMobile={() => setIsMobileSidebarOpen(false)}
        onCollapseToggle={() => setIsSidebarCollapsed((prev) => !prev)}
        onSelectNav={setActiveNav}
        onNewChat={handleNewChat}
        onSelectConversation={handleSelectConversation}
        onRenameConversation={handleRenameConversation}
        onDeleteConversation={handleDeleteConversation}
        onOpenSettings={() => setIsSettingsOpen(true)}
      />

      <main className="relative flex min-w-0 flex-1 flex-col overflow-hidden bg-[#10141d]">
        {/* Subtle ambient VOXA radial glow */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-80 bg-[radial-gradient(ellipse_at_top,rgba(99,102,241,0.08),transparent_70%)]"
        />

        <ChatHeader
          modelName={modelName}
          connectionStatus={connectionStatus}
          connectionDetails={connectionDetails}
          connectionLatencyMs={connectionLatencyMs}
          onRefreshStatus={() => void checkHealth()}
          totalSessionTokens={totalSessionTokens}
          activePresetId={promptConfig.activePresetId}
          isSidebarCollapsed={isSidebarCollapsed}
          onExpandSidebar={() => setIsSidebarCollapsed(false)}
          onOpenMobileSidebar={() => setIsMobileSidebarOpen(true)}
          onOpenSettings={() => setIsSettingsOpen(true)}
        />

        {activeNav === "chats" ? (
          <>
            <ChatWindow
              messages={activeMessages}
              isLoading={isGeneratingCurrent}
              isStopped={isStoppedCurrent}
              editingMessageId={editingMessageId}
              errorMessage={currentErrorMessage}
              canRetry={canRetry}
              onRetry={handleRetry}
              onDismissError={() => setErrorState(null)}
              onDismissStopped={() =>
                activeConversation && clearStoppedFor(activeConversation.id)
              }
              onStopAndEdit={handleStopAndEdit}
              onStartEdit={handleStartEditMessage}
              onCancelEdit={handleCancelEdit}
              onSaveEdit={handleSaveEditAndResend}
              onSelectSuggestion={(prompt) => sendMessage(prompt)}
              onFeedback={handleFeedback}
              onRegenerate={handleRegenerate}
            />
            <ChatInput
              value={input}
              onChange={setInput}
              onSend={() => sendMessage(input)}
              onStop={handleStopGeneration}
              onStopAndEdit={handleStopAndEdit}
              isLoading={isGeneratingCurrent}
              disabled={!isHydrated}
            />
          </>
        ) : (
          <WorkspaceViews
            section={activeNav === "settings" ? "projects" : activeNav}
            conversations={conversations}
            onBackToChats={() => setActiveNav("chats")}
            onUseTemplate={handleUseTemplate}
            onSelectConversation={handleSelectConversation}
          />
        )}
      </main>

      <PromptSettings
        open={isSettingsOpen}
        onOpenChange={setIsSettingsOpen}
        config={promptConfig}
        onSave={handleSavePromptConfig}
        onClearHistory={handleClearHistory}
        conversationCount={conversations.length}
      />
    </div>
  );
}
