"use client";

import {
  useInfiniteQuery,
  useMutation,
  useMutationState,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { useSyncExternalStore } from "react";
import { ApiError, getSession } from "./client-api";
import type {
  AdvisorReply,
  Audience,
  RoutineConversation,
  RoutineHistory,
  RoutineTurn,
} from "./routine-advisor";
import type { AccountUser, ApiEnvelope } from "./types";

async function storageRequest<T>(path: string, method = "GET", body?: object): Promise<T> {
  const response = await fetch(`/api/routine/chats${path}`, {
    method,
    ...(body
      ? { headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }
      : {}),
    cache: "no-store",
    signal: AbortSignal.timeout(20_000),
  });
  const result = (await response.json()) as ApiEnvelope<T>;
  if (!response.ok || !result.success) {
    throw new ApiError(
      result.success ? "Chat history is unavailable." : result.error.message,
      response.status,
    );
  }
  return result.data;
}

type Send = {
  chatId: string;
  turnId: string;
  audience?: Audience;
  text?: string;
  create?: boolean;
  /** A JPEG data URL to store with the question. */
  photo?: string;
};

class SendError extends Error {
  constructor(
    message: string,
    readonly savingQuestion: boolean,
  ) {
    super(message);
  }
}

export function useRoutineChats(selection?: string | null) {
  const client = useQueryClient();
  const session = useQuery({
    queryKey: ["me"],
    queryFn: () => getSession<AccountUser | null>(),
    retry: false,
  });
  const guest =
    session.data === null || (session.error instanceof ApiError && session.error.status === 401);
  const identity = session.data?.id ?? (guest ? "guest" : "");
  const historyKey = ["routine-history", identity] as const;
  const chatKey = (chatId: string) => ["routine-chat", identity, chatId] as const;
  const sendKey = ["routine-send", identity] as const;

  const history = useInfiniteQuery({
    queryKey: historyKey,
    queryFn: ({ pageParam }) => storageRequest<RoutineHistory>(`?page=${pageParam}&limit=30`),
    enabled: Boolean(identity),
    initialPageParam: 1,
    getNextPageParam: (last, pages) => (last.hasMore ? pages.length + 1 : undefined),
    retry: false,
  });
  const pages = history.data?.pages;
  const recent = pages?.[0];
  const chats = pages?.flatMap((page) => page.items) ?? [];
  const activeId = selection === undefined ? chats[0]?.id : selection;
  const sends = useMutationState({
    filters: { mutationKey: sendKey, exact: true },
    select: ({ state }) => ({
      input: state.variables as Send,
      error: state.error instanceof SendError ? state.error : undefined,
      status: state.status,
    }),
  });
  const latest = sends.findLast(({ input }) => input.chatId === activeId);
  const sending = latest?.status === "pending";
  const detail = useQuery({
    queryKey: chatKey(activeId ?? ""),
    queryFn: () => storageRequest<RoutineConversation>(`/${activeId}`),
    enabled: Boolean(identity && activeId && !(sending && latest.input.create)),
    retry: false,
  });

  const send = useMutation({
    mutationKey: sendKey,
    mutationFn: async (input: Send) => {
      const { chatId, turnId, text, create, audience, photo } = input;
      if (text !== undefined) {
        try {
          const chat = await storageRequest<RoutineConversation>(
            `/${chatId}/turns/${turnId}`,
            "PUT",
            { text, create, audience, photo: photo?.split(",")[1] },
          );
          await client.cancelQueries({ queryKey: chatKey(chatId) });
          client.setQueryData(chatKey(chatId), chat);
          void client.invalidateQueries({ queryKey: historyKey });
        } catch (error) {
          throw new SendError(
            error instanceof ApiError
              ? error.message
              : "We couldn’t confirm that your question was saved. Try again.",
            true,
          );
        }
      }
      try {
        const response = await fetch("/api/routine", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ chatId, turnId }),
          signal: AbortSignal.timeout(65_000),
        });
        const result = (await response.json()) as AdvisorReply & { error?: string };
        if (!response.ok) throw new Error(result.error);
        await client.cancelQueries({ queryKey: chatKey(chatId) });
        client.setQueryData<RoutineConversation>(
          chatKey(chatId),
          (chat) =>
            chat && {
              ...chat,
              pending: chat.pending === turnId ? undefined : chat.pending,
              turns: chat.turns.map((turn) =>
                turn.id === turnId ? { ...turn, reply: result } : turn,
              ),
            },
        );
      } catch (error) {
        throw new SendError(
          error instanceof Error && error.name === "Error" && error.message
            ? error.message
            : "Your question is saved. Try again to get an answer.",
          false,
        );
      }
    },
    onSettled: (_, __, input) => {
      void client.invalidateQueries({ queryKey: chatKey(input.chatId) });
      void client.invalidateQueries({ queryKey: historyKey });
    },
  });

  const removePhoto = useMutation({
    mutationFn: ({ chatId, turnId }: { chatId: string; turnId: string }) =>
      storageRequest(`/${chatId}/turns/${turnId}/photo`, "DELETE"),
    onSettled: (_, __, { chatId }) => client.invalidateQueries({ queryKey: chatKey(chatId) }),
  });

  const transfer = useMutation({
    mutationFn: async (kind: "guest" | "browser") => {
      if (kind === "guest") await storageRequest("/claim", "POST");
      else await importBrowserChats();
    },
    onSettled: () => client.invalidateQueries({ queryKey: historyKey }),
  });

  return {
    headline: recent,
    chats,
    activeId,
    history,
    detail,
    latest,
    sending,
    send,
    removePhoto,
    transfer,
    session,
    ready: Boolean(identity && recent),
    guest,
  };
}

// Only the previous release's browser data is read here. New chats are stored by the API.
const legacyKey = "emmac-routine-chats-v1";
const legacyEvent = "emmac-routine-history-imported";
const subscribe = (listener: () => void) => {
  window.addEventListener("storage", listener);
  window.addEventListener(legacyEvent, listener);
  return () => {
    window.removeEventListener("storage", listener);
    window.removeEventListener(legacyEvent, listener);
  };
};

function legacyExists() {
  try {
    const raw = window.localStorage.getItem(legacyKey);
    return Boolean(raw && JSON.parse(raw)?.conversations?.length);
  } catch {
    return false;
  }
}

export function useBrowserChatsAvailable() {
  return useSyncExternalStore(subscribe, legacyExists, () => false);
}

type BrowserChat = {
  id: string;
  audience?: Audience;
  updatedAt: number;
  entries: Array<{ from: "customer"; text: string } | { from: "agent"; reply: AdvisorReply }>;
};

async function importId(original: string, part: number) {
  if (part === 0) return original;
  const digest = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(`${original}:${part}`),
  );
  const hex = Array.from(new Uint8Array(digest).slice(0, 16), (byte) =>
    byte.toString(16).padStart(2, "0"),
  ).join("");
  return [
    hex.slice(0, 8),
    hex.slice(8, 12),
    hex.slice(12, 16),
    hex.slice(16, 20),
    hex.slice(20),
  ].join("-");
}

async function importBrowserChats() {
  const raw = window.localStorage.getItem(legacyKey);
  if (!raw) return;
  const { conversations } = JSON.parse(raw) as { conversations: BrowserChat[] };
  for (const chat of conversations) {
    const turns: RoutineTurn[] = [];
    for (const entry of chat.entries) {
      if (entry.from === "customer") turns.push({ id: `import-${turns.length}`, text: entry.text });
      else {
        const previous = turns.at(-1);
        if (!previous || previous.reply || entry.from !== "agent")
          throw new Error("This browser history could not be read.");
        previous.reply = entry.reply;
      }
    }
    const payload = {
      audience: chat.audience,
      updatedAt: new Date(chat.updatedAt).toISOString(),
      turns,
    };
    const size = new TextEncoder().encode(JSON.stringify(payload)).byteLength;
    const batch = turns.length <= 400 && size < 800_000 ? Math.max(1, turns.length) : 30;
    for (let start = 0; start < turns.length; start += batch) {
      const id = await importId(chat.id, start / batch);
      if (!/^[a-f0-9-]{36}$/.test(id)) throw new Error("This browser history could not be read.");
      await storageRequest(`/${id}/import`, "POST", {
        ...payload,
        turns: turns.slice(start, start + batch),
      });
    }
  }
  if (window.localStorage.getItem(legacyKey) === raw) window.localStorage.removeItem(legacyKey);
  window.dispatchEvent(new Event(legacyEvent));
}
