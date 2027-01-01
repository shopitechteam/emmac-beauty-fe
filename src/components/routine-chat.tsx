"use client";

import Link from "next/link";
import {
  ArrowRight,
  History,
  MessageSquare,
  MessageSquarePlus,
  SendHorizontal,
  Sparkles,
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
import { useBrowserChatsAvailable, useRoutineChats } from "@/lib/routine-conversations";

const historyDate = new Intl.DateTimeFormat("en-KE", {
  day: "numeric",
  month: "short",
  year: "numeric",
});

function starterQuestions(audience?: Audience) {
  return [
    audience === "him" ? "Help me with beard care" : "Build me a simple skincare routine",
    "Find products for my skin type",
    "Build a routine on a budget",
  ];
}

export function RoutineChat({
  audience,
  onClose,
  initialChat,
}: {
  audience?: Audience;
  onClose?: () => void;
  initialChat?: string | null;
}) {
  const [selection, setSelection] = useState(initialChat);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const id = useId();
  const log = useRef<HTMLDivElement>(null);
  const composer = useRef<HTMLInputElement>(null);
  const historyHeading = useRef<HTMLHeadingElement>(null);
  const legacyAvailable = useBrowserChatsAvailable();
  const {
    headline,
    chats,
    activeId,
    history,
    detail,
    latest,
    sending,
    send,
    transfer,
    session,
    ready,
    guest,
  } = useRoutineChats(selection);
  const conversation = detail.data;
  const draftKey = activeId ?? "new";
  const draft = drafts[draftKey] ?? "";
  const unsaved =
    latest?.input.text && !conversation?.turns.some(({ id }) => id === latest.input.turnId)
      ? latest.input
      : undefined;
  const last = conversation?.turns.at(-1);
  const pending = last && conversation?.pending === last.id ? last : undefined;
  const typing = Boolean(sending);
  const selectedTitle = conversation?.title ?? chats.find((chat) => chat.id === activeId)?.title;
  const suggestions =
    pending || unsaved || typing
      ? []
      : (last?.reply?.suggestions ?? (!activeId ? starterQuestions(audience) : []));
  const sessionError = session.isError && !guest;
  const historyError = !ready && (history.isError || sessionError);
  const detailError = activeId && detail.isError && !conversation && !unsaved;
  const failed =
    latest?.status === "error" && (unsaved || pending?.id === latest.input.turnId)
      ? latest.error?.message
      : undefined;
  const blocked = !ready || typing || Boolean(pending || unsaved || (activeId && !conversation));

  useEffect(() => {
    if (historyOpen) return;
    const target = log.current;
    if (!target) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    target.scrollTo({ top: target.scrollHeight, behavior: reduced ? "instant" : "smooth" });
  }, [conversation?.turns, typing, historyOpen, failed]);

  function select(chatId: string | null) {
    setSelection(chatId);
    setHistoryOpen(false);
    if (!onClose) {
      const url = new URL(window.location.href);
      url.searchParams.set("chat", chatId ?? "new");
      window.history.replaceState(null, "", url);
    }
    window.requestAnimationFrame(() => composer.current?.focus({ preventScroll: true }));
  }

  function toggleHistory() {
    setHistoryOpen((open) => !open);
    if (!historyOpen) window.requestAnimationFrame(() => historyHeading.current?.focus());
  }

  function submitQuestion(input: string) {
    const text = input.trim();
    if (!text || blocked || (send.isPending && send.variables?.chatId === activeId)) return;
    const create = !activeId;
    const chatId = activeId ?? crypto.randomUUID();
    setDrafts((previous) => ({ ...previous, [draftKey]: "" }));
    if (create) select(chatId);
    send.mutate({ chatId, turnId: crypto.randomUUID(), audience, text, create });
  }

  function retry() {
    if (typing || !activeId) return;
    if (pending) send.mutate({ chatId: activeId, turnId: pending.id });
    else if (unsaved) send.mutate(unsaved);
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    submitQuestion(draft);
  }

  return (
    <div className={`routine-chat ${onClose ? "is-widget" : "is-page"}`}>
      <div className="routine-chat-head">
        <LogoMark className="routine-avatar" />
        <div className="min-w-0 flex-1">
          <strong className="truncate">Emmac Skin Guide</strong>
          <span className="truncate">
            {typing ? "Thinking…" : (selectedTitle ?? "AI skincare assistant")}
          </span>
        </div>
        <button
          type="button"
          onClick={toggleHistory}
          className="routine-close routine-history-toggle"
          aria-label={historyOpen ? "Back to chat" : "Chat history"}
          aria-expanded={historyOpen}
          aria-controls={`${id}-history`}
          title="Chat history"
        >
          {historyOpen ? <X size={18} aria-hidden /> : <History size={18} aria-hidden />}
        </button>
        <button
          type="button"
          onClick={() => select(null)}
          className="routine-restart"
          title="New chat"
          aria-label="New chat"
        >
          <MessageSquarePlus size={17} aria-hidden /> <span>New chat</span>
        </button>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            className="routine-close"
            aria-label="Close skin guide"
          >
            <X size={19} aria-hidden />
          </button>
        )}
      </div>

      <div className={`routine-chat-body ${historyOpen ? "is-history-open" : ""}`}>
        <aside
          id={`${id}-history`}
          className="routine-history"
          aria-labelledby={`${id}-history-title`}
        >
          <h2 ref={historyHeading} tabIndex={-1} id={`${id}-history-title`}>
            Chat history
          </h2>
          {!ready && !historyError && <p role="status">Loading conversations…</p>}
          {historyError && (
            <div role="alert">
              <p>Chat history couldn’t load.</p>
              <button
                type="button"
                className="routine-text-action"
                onClick={() => void (sessionError ? session.refetch() : history.refetch())}
              >
                Try again
              </button>
            </div>
          )}
          {ready && chats.length === 0 && <p>Your conversations will appear here.</p>}
          {chats.length > 0 && (
            <ul className="routine-history-list">
              {chats.map((chat) => (
                <li key={chat.id}>
                  <button
                    type="button"
                    onClick={() => select(chat.id)}
                    aria-current={activeId === chat.id ? "true" : undefined}
                  >
                    <MessageSquare size={16} aria-hidden />
                    <span className="min-w-0">
                      <strong>{chat.title}</strong>
                      <time dateTime={chat.updatedAt}>
                        {historyDate.format(new Date(chat.updatedAt))}
                      </time>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
          {(history.hasNextPage || history.isFetchNextPageError) && (
            <button
              type="button"
              className="routine-text-action"
              disabled={history.isFetchingNextPage}
              onClick={() => void history.fetchNextPage()}
            >
              {history.isFetchingNextPage ? "Loading…" : "Load older chats"}
            </button>
          )}
          {(legacyAvailable || headline?.hasGuestChats || headline?.signedIn === false) && (
            <div className="routine-history-footer">
              {legacyAvailable && (
                <button
                  type="button"
                  className="routine-text-action"
                  disabled={!ready || transfer.isPending}
                  onClick={() => transfer.mutate("browser")}
                >
                  {transfer.isPending && transfer.variables === "browser"
                    ? "Importing…"
                    : "Import chats from this browser"}
                </button>
              )}
              {headline?.hasGuestChats && (
                <button
                  type="button"
                  className="routine-text-action"
                  disabled={transfer.isPending}
                  onClick={() => transfer.mutate("guest")}
                >
                  {transfer.isPending && transfer.variables === "guest"
                    ? "Moving…"
                    : "Move guest chats to my account"}
                </button>
              )}
              {transfer.isError && (
                <p role="alert">
                  {transfer.error.message || "Couldn’t save your chats. Try again."}
                </p>
              )}
              {transfer.isSuccess && <p role="status">Chats saved.</p>}
              {headline?.signedIn === false && (
                <Link className="routine-text-action" href="/account?tab=sign-in&next=/routine">
                  Sign in to sync across devices
                </Link>
              )}
            </div>
          )}
        </aside>

        <div className="routine-thread">
          <div
            ref={log}
            className="routine-log"
            role="log"
            aria-live="polite"
            aria-label="Conversation"
          >
            {historyError && (
              <div className="routine-welcome" role="alert">
                <h2>Chat history couldn’t load</h2>
                <div className="flex flex-wrap justify-center gap-3">
                  <button
                    type="button"
                    className="routine-text-action"
                    onClick={() => void (sessionError ? session.refetch() : history.refetch())}
                  >
                    Try again
                  </button>
                  <Link href="/account?tab=sign-in&next=/routine" className="routine-text-action">
                    Sign in
                  </Link>
                </div>
              </div>
            )}
            {!historyError &&
              (!ready || (activeId && !conversation && !unsaved && !detailError)) && (
                <div className="routine-welcome" role="status">
                  Loading conversation…
                </div>
              )}
            {detailError && (
              <div className="routine-welcome" role="alert">
                <h2>This conversation couldn’t open</h2>
                <div className="flex flex-wrap justify-center gap-3">
                  <button
                    type="button"
                    className="routine-text-action"
                    onClick={() => void detail.refetch()}
                  >
                    Try again
                  </button>
                  <button
                    type="button"
                    className="routine-text-action routine-history-fallback"
                    onClick={toggleHistory}
                  >
                    Chat history
                  </button>
                </div>
              </div>
            )}
            {ready && !activeId && (
              <div className="routine-welcome">
                <span className="routine-welcome-icon">
                  <Sparkles size={27} aria-hidden />
                </span>
                <h2>What can I help you with?</h2>
                <p>Ask about skincare, beard care, or finding products that fit your routine.</p>
              </div>
            )}
            {conversation?.turns.map((turn) => (
              <div key={turn.id} className="routine-turn">
                <p className="routine-bubble is-customer whitespace-pre-wrap wrap-anywhere">
                  {turn.text}
                </p>
                {turn.reply && <ReplyContent reply={turn.reply} />}
              </div>
            ))}
            {unsaved && (
              <p className="routine-bubble is-customer whitespace-pre-wrap wrap-anywhere">
                {unsaved.text}
              </p>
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
            {!typing && (pending || unsaved) && (
              <div className="routine-bubble is-agent">
                <p role="status">
                  {failed ??
                    (pending
                      ? "Your question is saved and waiting for an answer."
                      : "We couldn’t confirm that your question was saved.")}
                </p>
                <button type="button" className="routine-text-action" onClick={retry}>
                  Try again
                </button>
              </div>
            )}
          </div>

          {suggestions.length > 0 && ready && !blocked && (
            <div className="routine-choices" aria-label="Suggested questions">
              {suggestions.map((suggestion) => (
                <button key={suggestion} type="button" onClick={() => submitQuestion(suggestion)}>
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
              ref={composer}
              id={id}
              value={draft}
              onChange={(event) => setDrafts({ ...drafts, [draftKey]: event.target.value })}
              placeholder="Ask the Skin Guide…"
              autoComplete="off"
              maxLength={MAX_ROUTINE_QUESTION}
              disabled={!ready}
            />
            <button type="submit" aria-label="Send question" disabled={blocked || !draft.trim()}>
              <SendHorizontal size={19} aria-hidden />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

function ReplyContent({ reply }: { reply: AdvisorReply }) {
  return (
    <div className="flex min-w-0 flex-col items-start gap-2">
      <p className="routine-bubble is-agent whitespace-pre-wrap wrap-anywhere">{reply.message}</p>
      {reply.routine && <RoutineCard routine={reply.routine} />}
      {reply.products.length > 0 && (
        <ul aria-label="Suggested products" className="grid w-full gap-2">
          {reply.products.map((product, i) => (
            <li key={`${product.href}-${i}`}>
              <Link
                href={product.href}
                className="flex items-center gap-3 rounded-xl border border-emmac-line bg-emmac-paper p-3 text-left text-sm hover:border-emmac-rose"
              >
                <span className="min-w-0 flex-1">
                  <strong className="block wrap-anywhere text-emmac-berry">{product.name}</strong>
                  {product.reason && (
                    <span className="mt-1 block text-xs text-emmac-muted">{product.reason}</span>
                  )}
                </span>
                <span className="shrink-0 font-semibold text-emmac-ink">{product.price}</span>
                <ArrowRight size={16} aria-hidden="true" className="shrink-0 text-emmac-rose" />
              </Link>
            </li>
          ))}
        </ul>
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
