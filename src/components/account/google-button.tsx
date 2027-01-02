"use client";

import { useEffect, useEffectEvent, useRef, useState } from "react";
import type { ApiEnvelope } from "@/lib/types";
import { Skeleton } from "@/components/ui/skeleton";

type CredentialHandler = (response: { credential?: string }) => void;
type GoogleIdentity = {
  initialize(options: {
    client_id: string;
    nonce: string;
    callback: CredentialHandler;
    ux_mode: "popup";
  }): void;
  renderButton(
    container: HTMLElement,
    options: {
      type: "standard";
      theme: "outline";
      size: "large";
      text: "continue_with";
      shape: "pill";
      width: number;
    },
  ): void;
};

const scriptURL = "https://accounts.google.com/gsi/client";
const readyGoogle = () =>
  (window as Window & { google?: { accounts?: { id?: GoogleIdentity } } }).google?.accounts?.id;
let loading: Promise<GoogleIdentity> | undefined;
let preparing: Promise<{ clientId: string; nonce: string }> | undefined;
let configured: { google: GoogleIdentity; clientId: string; nonce: string } | undefined;
let handler: CredentialHandler | undefined;

function loadGoogle() {
  const google = readyGoogle();
  if (google) return Promise.resolve(google);
  loading ??= new Promise<GoogleIdentity>((resolve, reject) => {
    const script = document.createElement("script");
    script.src = scriptURL;
    script.async = true;
    const timeout = window.setTimeout(finish, 15_000);
    function finish() {
      window.clearTimeout(timeout);
      script.onload = script.onerror = null;
      const loaded = readyGoogle();
      if (loaded) resolve(loaded);
      else {
        script.remove();
        loading = undefined;
        reject(new Error("Google sign-in couldn’t load. Try again or use email."));
      }
    }
    script.onload = finish;
    script.onerror = finish;
    document.head.append(script);
  });
  return loading;
}

function prepareGoogle() {
  preparing ??= fetch("/api/session/google", { cache: "no-store" })
    .then(async (response) => {
      const result = (await response.json()) as ApiEnvelope<{ clientId: string; nonce: string }>;
      if (!response.ok || !result.success) throw new Error("Google sign-in is unavailable.");
      return result.data;
    })
    .finally(() => {
      preparing = undefined;
    });
  return preparing;
}

export function GoogleButton({
  onCredential,
  disabled = false,
}: {
  onCredential: (idToken: string) => void;
  disabled?: boolean;
}) {
  const target = useRef<HTMLDivElement>(null);
  const [attempt, setAttempt] = useState(0);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState("");
  const receive = useEffectEvent(({ credential }: { credential?: string }) => {
    if (credential && !disabled) onCredential(credential);
  });

  useEffect(() => {
    const container = target.current;
    if (!container) return;
    let cancelled = false;
    let resize: ResizeObserver | undefined;
    const callback: CredentialHandler = (response) => receive(response);
    handler = callback;

    void (async () => {
      try {
        const { clientId, nonce } = await prepareGoogle();
        if (cancelled) return;
        const google = await loadGoogle();
        if (cancelled) return;
        if (
          configured?.google !== google ||
          configured.clientId !== clientId ||
          configured.nonce !== nonce
        ) {
          google.initialize({
            client_id: clientId,
            nonce,
            callback: (response) => handler?.(response),
            ux_mode: "popup",
          });
          configured = { google, clientId, nonce };
        }
        let currentWidth = 0;
        const render = () => {
          const width = Math.min(400, Math.floor(container.getBoundingClientRect().width));
          if (width < 200 || width === currentWidth) return;
          currentWidth = width;
          container.replaceChildren();
          google.renderButton(container, {
            type: "standard",
            theme: "outline",
            size: "large",
            text: "continue_with",
            shape: "pill",
            width,
          });
        };
        render();
        resize = new ResizeObserver(render);
        resize.observe(container);
        setReady(true);
      } catch (failure) {
        if (!cancelled)
          setError(failure instanceof Error ? failure.message : "Google sign-in couldn’t load.");
      }
    })();

    return () => {
      cancelled = true;
      resize?.disconnect();
      if (handler === callback) handler = undefined;
      container.replaceChildren();
    };
  }, [attempt]);

  return (
    <div className="w-full max-w-100">
      <div ref={target} inert={disabled} className={disabled ? "opacity-55" : undefined} />
      {!ready && !error && (
        <Skeleton label="Loading Google sign-in">
          <p className="grid min-h-10 place-items-center rounded-full border border-emmac-line text-sm">
            Continue with Google
          </p>
        </Skeleton>
      )}
      {error && (
        <div
          className="flex flex-wrap items-baseline gap-x-2 gap-y-1 text-sm text-emmac-muted"
          role="status"
        >
          {error}
          <button
            type="button"
            className="font-semibold text-emmac-berry underline underline-offset-3"
            onClick={() => {
              setError("");
              setAttempt((previous) => previous + 1);
            }}
          >
            Retry
          </button>
        </div>
      )}
    </div>
  );
}
