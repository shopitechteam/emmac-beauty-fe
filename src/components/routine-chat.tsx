"use client";
import Link from "next/link";
import { ArrowRight, RotateCcw, SendHorizontal, X } from "lucide-react";
import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { LogoMark } from "@/components/logo";
import {
  scriptedAdvisor,
  type AdvisorInput,
  type AdvisorTurn,
  type Answers,
  type Audience,
  type Question,
  type Routine,
  type RoutineAdvisor,
} from "@/lib/routine-advisor";

type NewEntry = { from: "agent" | "customer"; text: string } | { from: "agent"; routine: Routine };
type Entry = NewEntry & { id: number };

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** How long the guide "types" before a message appears: longer messages take a little longer. */
function typingTime(text: string, reduced: boolean) {
  if (reduced) return 200;
  return Math.min(1700, 550 + text.length * 14);
}

export function RoutineChat({
  audience,
  advisor = scriptedAdvisor,
  onClose,
}: {
  audience?: Audience;
  advisor?: RoutineAdvisor;
  onClose?: () => void;
}) {
  const [entries, setEntries] = useState<Entry[]>([]);
  const [question, setQuestion] = useState<Question>();
  const [typing, setTyping] = useState(true);
  const [draft, setDraft] = useState("");
  const answers = useRef<Answers>({});
  const nextId = useRef(0);
  const run = useRef(0);
  const log = useRef<HTMLDivElement>(null);
  const busy = typing || !question;

  const add = useCallback(
    (entry: NewEntry) => setEntries((current) => [...current, { ...entry, id: nextId.current++ }]),
    [],
  );

  /** Plays the guide's turn one message at a time, with a typing indicator before each. */
  const play = useCallback(
    async (turn: AdvisorTurn, token: number) => {
      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      for (const text of turn.messages) {
        setTyping(true);
        await wait(typingTime(text, reduced));
        if (token !== run.current) return;
        setTyping(false);
        add({ from: "agent", text });
      }
      if (turn.routine) {
        setTyping(true);
        await wait(reduced ? 200 : 1400);
        if (token !== run.current) return;
        setTyping(false);
        add({ from: "agent", routine: turn.routine });
      }
      if (turn.question) {
        setTyping(true);
        await wait(typingTime(turn.question.text, reduced));
        if (token !== run.current) return;
        setTyping(false);
        add({ from: "agent", text: turn.question.text });
      }
      setQuestion(turn.question);
    },
    [add],
  );

  const ask = useCallback(
    async (input?: AdvisorInput) => {
      const token = run.current;
      try {
        const result = await advisor.respond(answers.current, input);
        if (token !== run.current) return;
        answers.current = result.answers;
        await play(result.turn, token);
      } catch {
        if (token !== run.current) return;
        setTyping(false);
        add({
          from: "agent",
          text: "Sorry, something went wrong on my side. Tap “Start over” to try again.",
        });
      }
    },
    [add, advisor, play],
  );

  // First load: state already starts empty with the guide typing.
  useEffect(() => {
    const counter = run;
    counter.current++;
    answers.current = audience ? { audience } : {};
    void ask();
    return () => {
      counter.current++;
    };
  }, [ask, audience]);

  const startOver = () => {
    run.current++;
    answers.current = audience ? { audience } : {};
    setEntries([]);
    setQuestion(undefined);
    setTyping(true);
    void ask();
  };

  useEffect(() => {
    if (entries.length < 2) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    log.current?.scrollTo({ top: log.current.scrollHeight, behavior: reduced ? "auto" : "smooth" });
  }, [entries, typing]);

  const reply = (input: AdvisorInput, label: string) => {
    if (busy) return;
    add({ from: "customer", text: label });
    setDraft("");
    setQuestion(undefined);
    setTyping(true);
    void ask(input);
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const text = draft.trim();
    if (text) reply({ text }, text);
  };

  return (
    <div className="routine-chat">
      <div className="routine-chat-head">
        <LogoMark className="routine-avatar" />
        <div>
          <strong>Emmac skin guide</strong>
          <span>{typing ? "Typing…" : "Online"}</span>
        </div>
        <button type="button" onClick={startOver} className="routine-restart">
          <RotateCcw size={15} aria-hidden /> Start over
        </button>
        {onClose && (
          <button type="button" onClick={onClose} className="routine-close" aria-label="Close chat">
            <X size={19} aria-hidden />
          </button>
        )}
      </div>

      <div ref={log} className="routine-log" role="log" aria-live="polite" aria-label="Conversation">
        {entries.map((entry) =>
          "routine" in entry ? (
            <RoutineCard key={entry.id} routine={entry.routine} />
          ) : (
            <p key={entry.id} className={`routine-bubble is-${entry.from}`}>
              {entry.text}
            </p>
          ),
        )}
        {typing && (
          <p className="routine-bubble is-agent routine-typing" aria-label="The guide is typing">
            <span />
            <span />
            <span />
          </p>
        )}
      </div>

      {question && !typing && (
        <div className="routine-choices" aria-label="Suggested answers">
          {question.choices.map((choice) => (
            <button
              key={choice.value}
              type="button"
              onClick={() => reply({ choice: choice.value }, choice.label)}
            >
              {choice.label}
            </button>
          ))}
        </div>
      )}

      <form className="routine-compose" onSubmit={submit}>
        <label htmlFor="routine-message" className="sr-only">
          Your answer
        </label>
        <input
          id="routine-message"
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          placeholder={question ? "Type your answer…" : "Tap Start over to begin again"}
          autoComplete="off"
          disabled={!question}
        />
        <button type="submit" aria-label="Send" disabled={busy || !draft.trim()}>
          <SendHorizontal size={19} aria-hidden />
        </button>
      </form>
    </div>
  );
}

function RoutineCard({ routine }: { routine: Routine }) {
  return (
    <section className="routine-card" aria-label={routine.title}>
      <h2>{routine.title}</h2>
      <p>{routine.intro}</p>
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
              <Link href={step.href}>
                {step.linkLabel} <ArrowRight size={14} aria-hidden />
              </Link>
            </div>
          </li>
        ))}
      </ol>
      <Link href={routine.shopAll.href} className="button button-dark">
        {routine.shopAll.label} <ArrowRight size={17} aria-hidden />
      </Link>
      <small>
        This is general guidance, not medical advice. Rather ask in person? Visit us in Mairo Inya,
        Nyahururu, 8am–6pm.
      </small>
    </section>
  );
}
