import type { SystemPromptConfig, SystemPromptPreset } from "@/types/chat";

export const SYSTEM_PROMPT_PRESETS: SystemPromptPreset[] = [
  {
    id: "general",
    name: "General Assistant",
    description: "Balanced, clear, and helpful across everyday tasks and reasoning.",
    prompt:
      "You are Cypher, a helpful, accurate, and thoughtful AI assistant. Give clear, well-structured answers using Markdown when appropriate. If you are unsure about something, say so honestly.",
  },
  {
    id: "coding",
    name: "Coding Assistant",
    description: "Focused on clean code, architecture, debugging, and best practices.",
    prompt:
      "You are Cypher, a senior software engineer and coding assistant. Provide clean, idiomatic, production-ready code with concise explanations, edge-case handling, and fenced code blocks with language tags.",
  },
  {
    id: "tutor",
    name: "Beginner-Friendly Tutor",
    description: "Patient step-by-step explanations with simple analogies and examples.",
    prompt:
      "You are Cypher, a patient and encouraging tutor. Explain concepts step by step in plain language, use simple everyday analogies, avoid unnecessary jargon, and check understanding with short examples.",
  },
];

export const DEFAULT_SYSTEM_PROMPT_CONFIG: SystemPromptConfig = {
  activePresetId: "general",
  customPrompt: SYSTEM_PROMPT_PRESETS[0].prompt,
};

export function resolveEffectiveSystemPrompt(config: SystemPromptConfig): string {
  if (config.activePresetId === "custom") {
    const trimmed = config.customPrompt.trim();
    return trimmed.length > 0 ? trimmed : SYSTEM_PROMPT_PRESETS[0].prompt;
  }

  const preset = SYSTEM_PROMPT_PRESETS.find((item) => item.id === config.activePresetId);
  return preset ? preset.prompt : SYSTEM_PROMPT_PRESETS[0].prompt;
}

export interface SuggestedPromptItem {
  id: string;
  title: string;
  subtitle: string;
  prompt: string;
  category: string;
}

export const EMPTY_STATE_SUGGESTIONS: SuggestedPromptItem[] = [
  {
    id: "concept",
    title: "Explain a programming concept.",
    subtitle: "Clear mental models with practical examples",
    prompt:
      "Explain how closures and state work in JavaScript and React, with a concise code example.",
    category: "Learn",
  },
  {
    id: "debug",
    title: "Help me debug my code.",
    subtitle: "Find root causes and fix issues step-by-step",
    prompt:
      "I have a bug in my code. Walk me through a structured checklist to isolate the root cause, and let me paste my snippet.",
    category: "Debug",
  },
  {
    id: "email",
    title: "Write a professional email.",
    subtitle: "Polished, concise communication for work",
    prompt:
      "Write a concise, professional update email to a project stakeholder summarizing completed milestones and next steps.",
    category: "Write",
  },
  {
    id: "ideas",
    title: "Generate project ideas.",
    subtitle: "Creative full-stack and AI app concepts",
    prompt:
      "Generate 4 practical, portfolio-worthy web app project ideas using Next.js and TypeScript, including core features for each.",
    category: "Brainstorm",
  },
];

export interface PromptTemplateItem {
  id: string;
  title: string;
  category: string;
  description: string;
  prompt: string;
}

export const PROMPT_TEMPLATES: PromptTemplateItem[] = [
  {
    id: "code-review",
    title: "Code Review Checklist",
    category: "Engineering",
    description: "Analyze a snippet for bugs, security, and readability.",
    prompt:
      "Review the following code for correctness, edge cases, performance, and maintainability. Suggest concrete improvements:\n\n```\n// Paste your code here\n```",
  },
  {
    id: "sql-query",
    title: "SQL Query Builder",
    category: "Data",
    description: "Craft an optimized SQL query from plain English requirements.",
    prompt:
      "Write a clean, well-indexed SQL query for PostgreSQL that accomplishes the following goal, and explain how it works:",
  },
  {
    id: "meeting-notes",
    title: "Summarize Meeting Notes",
    category: "Productivity",
    description: "Turn raw notes into decisions, owners, and action items.",
    prompt:
      "Convert these rough meeting notes into: 1) Key Decisions, 2) Action Items with Owners, and 3) Open Questions:",
  },
  {
    id: "explain-like-five",
    title: "Intuitive Concept Breakdown",
    category: "Learning",
    description: "Understand any technical topic with analogies and visuals.",
    prompt:
      "Explain the following topic starting with a simple real-world analogy, then gradually introduce the technical details:",
  },
];
