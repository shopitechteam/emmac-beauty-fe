"use client";

import Link from "next/link";
import {
  ArrowRight,
  History,
  MessageSquare,
  MessageSquarePlus,
  SendHorizontal,
  X,
} from "lucide-react";
import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { LogoMark } from "@/components/logo";
import {
  MAX_ROUTINE_QUESTION,
  type AdvisorReply,
  type Audience,
  type Routine,
} from "@/lib/routine-advisor";
import {
  retryRoutineChat,
  selectRoutineChat,
  sendRoutineMessage,
  useRoutineChats,
} from "@/lib/routine-conversations";

const historyDate = new Intl.DateTimeFormat("en-KE", {
  day: "numeric",
  month: "short",
  year: "numeric",
});

function opening(audience?: Audience): AdvisorReply {
  return {
    message:
      "Hi, I’m the Emmac AI skin guide. Tell me what you’d like help with, or pick a topic below.",
    suggestions: [
      ...(audience === "him"
        ? ["Help me with beard care"]
        : ["Build me a simple skincare routine"]),
      "Find products for my skin type",
      "Build a routine on a budget",
    ],
    products: [],
  };
}

export function RoutineChat({ audience, onClose }: { audience?: Audience; onClose?: () => void }) {
  const { saved, pending, errors, storageAvailable } = useRoutineChats();
  const [historyOpen, setHistoryOpen] = useState(false);
  const [draft, setDraft] = useState<{ chatId: string | null; text: string }>();
  const id = useId();
  const log = useRef<HTMLDivElement>(null);
  const historyHeading = useRef<HTMLHeadingElement>(null);
  const active = saved.conversations.find((chat) => chat.id === saved.activeId);
  const entries = active?.entries;
  const last = entries?.at(-1);
  const typing = active ? pending.has(active.id) : false;
  const error =
    active && !typing && last?.from === "customer"
      ? (errors.get(active.id) ?? "This question hasn’t been answered yet.")
      : "";
  const welcome = opening(active?.audience ?? audience);
  const suggestions = last
    ? last.from === "agent"
      ? last.reply.suggestions
      : []
    : welcome.suggestions;
  const draftText = draft?.chatId === saved.activeId ? draft.text : "";

  useEffect(() => {
    if (historyOpen) {
      historyHeading.current?.focus();
      return;
    }
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    log.current?.scrollTo({
      top: log.current.scrollHeight,
      behavior: reduced ? "instant" : "smooth",
    });
  }, [entries, typing, error, historyOpen]);

  const openConversation = (chatId: string | null) => {
    selectRoutineChat(chatId);
    setDraft(undefined);
    setHistoryOpen(false);
  };

  const reply = (input: string) => {
    const text = input.trim();
    if (!text || typing) return;
    sendRoutineMessage(active?.id, audience, text);
    setDraft(undefined);
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    reply(draftText);
  };

  return (
    <div className="routine-chat">
      <div className="routine-chat-head">
        <LogoMark className="routine-avatar" />
        <div className="min-w-0 flex-1">
          <strong className="truncate">Emmac skin guide</strong>
          <span>{typing ? "Thinking…" : "AI assistant"}</span>
        </div>
        <button
          type="button"
          onClick={() => setHistoryOpen((open) => !open)}
          className="routine-close"
          aria-label="Chat history"
          aria-expanded={historyOpen}
          aria-controls={`${id}-history`}
          title="Chat history"
        >
          <History size={19} aria-hidden />
        </button>
        <button
          type="button"
          onClick={() => openConversation(null)}
          className="routine-close"
          aria-label="New chat"
          title="New chat"
        >
          <MessageSquarePlus size={19} aria-hidden />
        </button>
        {onClose && (
          <button type="button" onClick={onClose} className="routine-close" aria-label="Close chat">
            <X size={19} aria-hidden />
          </button>
        )}
      </div>

      {!storageAvailable && (
        <p
          role="status"
          className="shrink-0 border-b border-emmac-line bg-emmac-pale px-4 py-2 text-xs text-emmac-berry"
        >
          This browser couldn’t save your chats. They’re available until you reload.
        </p>
      )}

      {historyOpen ? (
        <section
          id={`${id}-history`}
          aria-labelledby={`${id}-history-title`}
          className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-4 sm:px-5"
        >
          <div className="mb-4 flex flex-wrap items-start justify-between gap-2">
            <div>
              <h2
                ref={historyHeading}
                id={`${id}-history-title`}
                tabIndex={-1}
                className="font-emmac-display text-2xl text-emmac-berry"
              >
                Chat history
              </h2>
              <p className="mt-1 text-xs text-emmac-muted">Saved in this browser</p>
            </div>
            <button
              type="button"
              onClick={() => openConversation(null)}
              className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-emmac-berry px-3 text-sm font-semibold text-white hover:bg-emmac-rose"
            >
              <MessageSquarePlus size={16} aria-hidden /> New chat
            </button>
          </div>

          {saved.conversations.length ? (
            <ul className="grid gap-2">
              {[...saved.conversations]
                .sort((a, b) => b.updatedAt - a.updatedAt)
                .map((chat) => (
                  <li key={chat.id}>
                    <button
                      type="button"
                      onClick={() => openConversation(chat.id)}
                      aria-current={chat.id === saved.activeId ? "true" : undefined}
                      className="flex min-h-14 w-full items-center gap-3 rounded-xl border border-emmac-line bg-emmac-paper px-3 py-2 text-left text-emmac-ink hover:border-emmac-rose aria-[current=true]:bg-emmac-pale"
                    >
                      <MessageSquare size={18} className="shrink-0 text-emmac-rose" aria-hidden />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-semibold">{chat.title}</span>
                        <time
                          className="block text-xs text-emmac-muted"
                          dateTime={new Date(chat.updatedAt).toISOString()}
                        >
                          {historyDate.format(chat.updatedAt)}
                        </time>
                      </span>
                      <ArrowRight size={15} className="shrink-0 text-emmac-rose" aria-hidden />
                    </button>
                  </li>
                ))}
            </ul>
          ) : (
            <p className="rounded-xl border border-emmac-line bg-emmac-cream p-4 text-sm text-emmac-muted">
              No conversations yet. Your first chat will appear here.
            </p>
          )}
        </section>
      ) : (
        <>
          <div
            ref={log}
            className="routine-log"
            role="log"
            aria-live="polite"
            aria-label="Conversation"
          >
            <p className="routine-bubble is-agent">{welcome.message}</p>
            {entries?.map((entry, index) =>
              entry.from === "customer" ? (
                <p key={index} className="routine-bubble is-customer wrap-anywhere">
                  {entry.text}
                </p>
              ) : (
                <div key={index} className="flex min-w-0 flex-col items-start gap-2">
                  <p className="routine-bubble is-agent whitespace-pre-wrap wrap-anywhere">
                    {entry.reply.message}
                  </p>
                  {entry.reply.routine && <RoutineCard routine={entry.reply.routine} />}
                  {entry.reply.products.length > 0 && (
                    <ul aria-label="Suggested products" className="grid w-full gap-2">
                      {entry.reply.products.map((product, i) => (
                        <li key={`${product.href}-${i}`}>
                          <Link
                            href={product.href}
                            className="flex items-center gap-3 rounded-xl border border-emmac-line bg-emmac-paper p-3 text-left text-sm hover:border-emmac-rose"
                          >
                            <span className="min-w-0 flex-1">
                              <strong className="block wrap-anywhere text-emmac-berry">
                                {product.name}
                              </strong>
                              {product.reason && (
                                <span className="mt-1 block text-xs text-emmac-muted">
                                  {product.reason}
                                </span>
                              )}
                            </span>
                            <span className="shrink-0 font-semibold text-emmac-ink">
                              {product.price}
                            </span>
                            <ArrowRight
                              size={16}
                              aria-hidden="true"
                              className="shrink-0 text-emmac-rose"
                            />
                          </Link>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              ),
            )}
            {typing && (
              <p
                className="routine-bubble is-agent routine-typing"
                aria-label="The AI guide is thinking"
              >
                <span />
                <span />
                <span />
              </p>
            )}
            {error && active && (
              <div className="routine-bubble is-agent">
                <p role="alert">{error}</p>
                <button
                  type="button"
                  className="mt-2 min-h-11 font-semibold text-emmac-rose underline"
                  onClick={() => retryRoutineChat(active.id)}
                >
                  Try again
                </button>
              </div>
            )}
          </div>

          {suggestions.length > 0 && !typing && (
            <div className="routine-choices" aria-label="Suggested questions">
              {suggestions.map((suggestion) => (
                <button key={suggestion} type="button" onClick={() => reply(suggestion)}>
                  {suggestion}
                </button>
              ))}
            </div>
          )}

          <form className="routine-compose" onSubmit={submit}>
            <label htmlFor={id} className="sr-only">
              Your question
            </label>
            <input
              id={id}
              value={draftText}
              onChange={(event) => setDraft({ chatId: saved.activeId, text: event.target.value })}
              placeholder="Ask about skincare or products…"
              autoComplete="off"
              maxLength={MAX_ROUTINE_QUESTION}
            />
            <button type="submit" aria-label="Send" disabled={typing || !draftText.trim()}>
              <SendHorizontal size={19} aria-hidden />
            </button>
          </form>
        </>
      )}
    </div>
  );
}

function RoutineCard({ routine }: { routine: Routine }) {
  return (
    <section className="routine-card min-w-0 wrap-anywhere" aria-label={routine.title}>
      <h2>{routine.title}</h2>
      {routine.intro && <p>{routine.intro}</p>}
      <ol>
        {routine.steps.map((step, index) => (
          <li key={`${step.title}-${index}`}>
            <span className="routine-step-number" aria-hidden>
              {index + 1}
            </span>
            <div>
              <span className="routine-step-when">{step.when}</span>
              <h3>{step.title}</h3>
              <p>{step.why}</p>
              {step.product && (
                <Link href={step.product.href}>
                  {step.product.name} <ArrowRight size={14} aria-hidden />
                </Link>
              )}
            </div>
          </li>
        ))}
      </ol>
      <Link href="/shop" className="button button-dark">
        Browse the shop <ArrowRight size={17} aria-hidden />
      </Link>
      <small>
        General cosmetic guidance. For persistent irritation, speak with a qualified clinician.
      </small>
    </section>
  );
}
