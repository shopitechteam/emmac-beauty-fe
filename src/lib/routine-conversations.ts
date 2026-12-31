"use client";

import { useSyncExternalStore } from "react";
import {
  MAX_ROUTINE_REPLY,
  MAX_ROUTINE_TURNS,
  type AdvisorMessage,
  type AdvisorReply,
  type Audience,
} from "./routine-advisor";

type Entry = { from: "customer"; text: string } | { from: "agent"; reply: AdvisorReply };

type Conversation = {
  id: string;
  title: string;
  audience?: Audience;
  updatedAt: number;
  entries: Entry[];
};

type SavedChats = {
  activeId: string | null;
  conversations: Conversation[];
};

type ChatSnapshot = {
  saved: SavedChats;
  pending: ReadonlySet<string>;
  errors: ReadonlyMap<string, string>;
  storageAvailable: boolean;
};

const storageKey = "emmac-routine-chats-v1";
const initial: ChatSnapshot = {
  saved: { activeId: null, conversations: [] },
  pending: new Set(),
  errors: new Map(),
  storageAvailable: true,
};

const listeners = new Set<() => void>();
let snapshot = initial;
let lastSaved: string | null | undefined;
let listening = false;

function publish(change: Partial<ChatSnapshot>) {
  snapshot = { ...snapshot, ...change };
  for (const listener of listeners) listener();
}

function readSavedChats(): Partial<ChatSnapshot> | undefined {
  try {
    const raw = window.localStorage.getItem(storageKey);
    if (raw === lastSaved) return;
    lastSaved = raw;
    if (!raw) return { saved: initial.saved };
    const saved = JSON.parse(raw) as SavedChats | null;
    if (!saved || !Array.isArray(saved.conversations)) return { storageAvailable: false };
    const conversations = saved.conversations.filter(
      (chat) =>
        chat &&
        typeof chat.id === "string" &&
        typeof chat.title === "string" &&
        typeof chat.updatedAt === "number" &&
        Array.isArray(chat.entries),
    );
    return {
      saved: {
        activeId: conversations.some((chat) => chat.id === saved.activeId) ? saved.activeId : null,
        conversations,
      },
      storageAvailable: true,
    };
  } catch {
    return snapshot.storageAvailable ? { storageAvailable: false } : undefined;
  }
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function getSnapshot() {
  if (!listening && typeof window !== "undefined") {
    listening = true;
    snapshot = { ...snapshot, ...readSavedChats() };
    window.addEventListener("storage", (event) => {
      if (event.storageArea !== window.localStorage || (event.key && event.key !== storageKey))
        return;
      const change = readSavedChats();
      if (change) publish(change);
    });
  }
  return snapshot;
}

export function useRoutineChats() {
  return useSyncExternalStore(subscribe, getSnapshot, () => initial);
}

function save(update: (saved: SavedChats) => SavedChats) {
  // Pick up changes in other tabs before writing a reply to its own conversation.
  const latest = readSavedChats();
  const saved = update(latest?.saved ?? getSnapshot().saved);
  let storageAvailable = true;
  try {
    const raw = JSON.stringify(saved);
    window.localStorage.setItem(storageKey, raw);
    lastSaved = raw;
  } catch {
    storageAvailable = false;
  }
  publish({ saved, storageAvailable });
}

export function selectRoutineChat(activeId: string | null) {
  save((saved) => ({ ...saved, activeId }));
}

function updateConversation(id: string, onUpdate: (chat: Conversation) => Conversation) {
  save((saved) => ({
    ...saved,
    conversations: saved.conversations.map((chat) => (chat.id === id ? onUpdate(chat) : chat)),
  }));
}

function replyForContext(reply: AdvisorReply) {
  return [
    reply.message,
    ...(reply.routine?.steps.map(
      ({ when, title, why, product }) =>
        `${when}: ${title}. ${why}${product ? ` Suggested: ${product.name}.` : ""}`,
    ) ?? []),
    ...reply.products.map(({ name }) => `Suggested: ${name}.`),
  ]
    .join("\n")
    .slice(0, MAX_ROUTINE_REPLY);
}

async function ask(conversation: Conversation) {
  const { id } = conversation;
  if (snapshot.pending.has(id)) return;
  const last = conversation.entries.at(-1);
  if (last?.from !== "customer") return;

  const errors = new Map(snapshot.errors);
  errors.delete(id);
  publish({ pending: new Set([...snapshot.pending, id]), errors });

  try {
    const messages = conversation.entries
      .slice(-MAX_ROUTINE_TURNS)
      .map<AdvisorMessage>((entry) =>
        entry.from === "customer"
          ? { role: "user", text: entry.text }
          : { role: "assistant", text: replyForContext(entry.reply) },
      );
    const response = await fetch("/api/routine", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ audience: conversation.audience, messages }),
      signal: AbortSignal.timeout(40_000),
    });
    if (!response.ok) {
      const result = (await response.json().catch(() => null)) as { error?: string } | null;
      throw new Error(result?.error || "The AI skin guide is temporarily unavailable.");
    }
    const reply = (await response.json()) as AdvisorReply;
    updateConversation(id, (current) => {
      const latest = current.entries.at(-1);
      if (
        latest?.from !== "customer" ||
        latest.text !== last.text ||
        current.entries.length !== conversation.entries.length
      )
        return current;
      return {
        ...current,
        updatedAt: Date.now(),
        entries: [...current.entries, { from: "agent", reply }],
      };
    });
  } catch (failure) {
    publish({
      errors: new Map(snapshot.errors).set(
        id,
        failure instanceof Error && failure.name === "Error"
          ? failure.message
          : "The AI skin guide couldn’t answer. Please try again.",
      ),
    });
  } finally {
    const pending = new Set(snapshot.pending);
    pending.delete(id);
    publish({ pending });
  }
}

export function sendRoutineMessage(
  id: string | undefined,
  audience: Audience | undefined,
  text: string,
) {
  if (id && snapshot.pending.has(id)) return;
  const entry: Entry = { from: "customer", text };
  const updatedAt = Date.now();
  save((saved) => {
    const previous = saved.conversations.find((chat) => chat.id === id);
    const chat: Conversation = previous
      ? { ...previous, updatedAt, entries: [...previous.entries, entry] }
      : {
          id: crypto.randomUUID(),
          title: text.replace(/\s+/g, " ").slice(0, 80),
          audience,
          updatedAt,
          entries: [entry],
        };
    return {
      activeId: chat.id,
      conversations: [chat, ...saved.conversations.filter((existing) => existing.id !== id)],
    };
  });
  const chat = snapshot.saved.conversations[0];
  if (chat) void ask(chat);
}

export function retryRoutineChat(id: string) {
  const chat = getSnapshot().saved.conversations.find((item) => item.id === id);
  if (chat) void ask(chat);
}
