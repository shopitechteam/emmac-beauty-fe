"use client";

import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { LockKeyhole, ShieldCheck, Trash2, UserRound } from "lucide-react";
import { ApiError, apiRequest, getSession, sessionRequest } from "@/lib/client-api";
import { GoogleButton } from "./google-button";
import type { AccountUser } from "@/lib/types";

const inputClass =
  "mt-1.5 w-full rounded-lg border border-emmac-line bg-white px-3.5 py-2.5 text-sm text-emmac-ink outline-none focus:border-emmac-rose focus:ring-2 focus:ring-emmac-rose/15";
const actionClass =
  "mt-5 rounded-lg bg-emmac-berry px-5 py-2.5 text-sm font-semibold text-white hover:bg-emmac-rose disabled:opacity-50";

export function ProfileSettings({ user }: { user: AccountUser }) {
  const client = useQueryClient();
  const [form, setForm] = useState({
    firstName: user.firstName,
    lastName: user.lastName,
    phone: user.phone || "",
  });
  const [notice, setNotice] = useState("");
  const save = useMutation({
    mutationFn: () =>
      apiRequest<AccountUser>("auth/me", { method: "PATCH", body: JSON.stringify(form) }),
    onSuccess: (data) => {
      client.setQueryData(["me"], data);
      setForm({ firstName: data.firstName, lastName: data.lastName, phone: data.phone || "" });
      setNotice("Your details have been updated.");
    },
  });
  const dirty =
    form.firstName !== user.firstName ||
    form.lastName !== user.lastName ||
    form.phone !== (user.phone || "");
  return (
    <section
      className="rounded-2xl border border-emmac-line bg-emmac-paper p-5 sm:p-7"
      aria-labelledby="profile-heading"
    >
      <div className="flex items-center gap-3">
        <span className="grid size-10 place-items-center rounded-full bg-emmac-pale text-emmac-rose">
          <UserRound size={20} />
        </span>
        <div>
          <h2
            id="profile-heading"
            className="font-emmac-display text-2xl text-emmac-berry sm:text-3xl"
          >
            Personal details
          </h2>
          <p className="text-sm text-emmac-muted">Keep your contact details up to date.</p>
        </div>
      </div>
      <form
        className="mt-6"
        onSubmit={(event) => {
          event.preventDefault();
          setNotice("");
          save.mutate();
        }}
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="text-sm font-semibold text-emmac-ink">
            First name
            <input
              className={inputClass}
              required
              maxLength={80}
              autoComplete="given-name"
              value={form.firstName}
              onChange={(event) => setForm({ ...form, firstName: event.target.value })}
            />
          </label>
          <label className="text-sm font-semibold text-emmac-ink">
            Last name
            <input
              className={inputClass}
              required
              maxLength={80}
              autoComplete="family-name"
              value={form.lastName}
              onChange={(event) => setForm({ ...form, lastName: event.target.value })}
            />
          </label>
        </div>
        <label className="mt-4 block text-sm font-semibold text-emmac-ink">
          Kenyan mobile number
          <input
            className={inputClass}
            type="tel"
            inputMode="tel"
            pattern="([+]254|254|0)[17][0-9]{8}"
            title="Use a Kenyan mobile number such as 0712345678"
            placeholder="0712345678"
            autoComplete="tel"
            value={form.phone}
            onChange={(event) => setForm({ ...form, phone: event.target.value })}
          />
        </label>
        <label className="mt-4 block text-sm font-semibold text-emmac-ink">
          Email address
          <input
            className={`${inputClass} bg-emmac-pale text-emmac-muted`}
            readOnly
            value={user.email}
          />
        </label>
        <p className="mt-1.5 text-xs text-emmac-muted">
          Your email is used to sign in and cannot be changed here.
        </p>
        {notice && (
          <p
            role="status"
            className="mt-4 rounded-lg bg-emmac-pale px-3 py-2 text-sm text-emmac-berry"
          >
            {notice}
          </p>
        )}
        {save.isError && (
          <p role="alert" className="mt-4 text-sm text-red-700">
            {save.error.message}
          </p>
        )}
        <button type="submit" disabled={!dirty || save.isPending} className={actionClass}>
          {save.isPending ? "Saving..." : "Save changes"}
        </button>
      </form>
    </section>
  );
}

export function SecuritySettings({
  user,
  onSignedOut,
}: {
  user: AccountUser;
  onSignedOut: (notice?: string) => Promise<void>;
}) {
  const passwordless = user.hasPassword === false;
  const [password, setPassword] = useState({ current: "", next: "", confirm: "" });
  const [closeOpen, setCloseOpen] = useState(false);
  const [closePhrase, setClosePhrase] = useState("");
  const [closePassword, setClosePassword] = useState("");
  const change = useMutation({
    mutationFn: () =>
      apiRequest<{ changed: boolean }>("auth/password", {
        method: "POST",
        body: JSON.stringify({ currentPassword: password.current, newPassword: password.next }),
      }),
    onSuccess: async () => {
      setPassword({ current: "", next: "", confirm: "" });
      await onSignedOut("Password updated. Please sign in again.");
    },
  });
  const setGooglePassword = useMutation({
    mutationFn: async (idToken: string) => {
      const input = { idToken, newPassword: password.next };
      try {
        return await sessionRequest<{ changed: boolean }>("google-password", input);
      } catch (error) {
        if (!(error instanceof ApiError) || error.code !== "UNAUTHORIZED") throw error;
        await getSession<AccountUser>();
        return sessionRequest<{ changed: boolean }>("google-password", input);
      }
    },
    onSuccess: async () => {
      setPassword({ current: "", next: "", confirm: "" });
      await onSignedOut("Password set. Please sign in again.");
    },
  });
  const close = useMutation({
    mutationFn: () =>
      apiRequest<{ closed: boolean }>("auth/me", {
        method: "DELETE",
        body: JSON.stringify({ password: closePassword }),
      }),
    onSuccess: async () => {
      await onSignedOut("Your account has been closed.");
    },
  });
  return (
    <div className="space-y-5">
      <section
        className="rounded-2xl border border-emmac-line bg-emmac-paper p-5 sm:p-7"
        aria-labelledby="password-heading"
      >
        <div className="flex items-center gap-3">
          <span className="grid size-10 place-items-center rounded-full bg-emmac-pale text-emmac-rose">
            <ShieldCheck size={20} />
          </span>
          <div>
            <h2
              id="password-heading"
              className="font-emmac-display text-2xl text-emmac-berry sm:text-3xl"
            >
              Password & security
            </h2>
            <p className="text-sm text-emmac-muted">
              {passwordless
                ? "Set an Emmac password to enable email sign-in and confirm account closure."
                : "Change your password if you think someone else knows it."}
            </p>
          </div>
        </div>
        <form
          className="mt-6 grid gap-4"
          onSubmit={(event) => {
            event.preventDefault();
            if (!passwordless && password.next === password.confirm) change.mutate();
          }}
        >
          {!passwordless && (
            <label className="text-sm font-semibold text-emmac-ink">
              Current password
              <input
                className={inputClass}
                type="password"
                required
                autoComplete="current-password"
                value={password.current}
                onChange={(event) => setPassword({ ...password, current: event.target.value })}
              />
            </label>
          )}
          <label className="text-sm font-semibold text-emmac-ink">
            New password
            <input
              className={inputClass}
              type="password"
              required
              minLength={8}
              autoComplete="new-password"
              value={password.next}
              onChange={(event) => setPassword({ ...password, next: event.target.value })}
            />
          </label>
          <label className="text-sm font-semibold text-emmac-ink">
            Confirm new password
            <input
              className={inputClass}
              type="password"
              required
              minLength={8}
              autoComplete="new-password"
              value={password.confirm}
              onChange={(event) => setPassword({ ...password, confirm: event.target.value })}
            />
          </label>
          <p className="text-xs text-emmac-muted">
            At least 8 characters with uppercase, lowercase and a number.
          </p>
          {password.confirm && password.next !== password.confirm && (
            <p role="alert" className="text-sm text-red-700">
              New passwords do not match.
            </p>
          )}
          {change.isError && (
            <p role="alert" className="text-sm text-red-700">
              {change.error.message}
            </p>
          )}
          {passwordless ? (
            <>
              <p className="text-sm text-emmac-muted">
                Confirm your Google account to save the password.
              </p>
              <GoogleButton
                disabled={
                  setGooglePassword.isPending ||
                  password.next.length < 8 ||
                  password.next !== password.confirm
                }
                onCredential={(idToken) => setGooglePassword.mutate(idToken)}
              />
              {setGooglePassword.isPending && (
                <p className="text-sm text-emmac-muted" role="status">
                  Saving password…
                </p>
              )}
              {setGooglePassword.isError && (
                <p role="alert" className="text-sm text-red-700">
                  {setGooglePassword.error.message}
                </p>
              )}
            </>
          ) : (
            <button
              type="submit"
              disabled={change.isPending || password.next !== password.confirm}
              className={`${actionClass} mt-1 inline-flex w-fit items-center gap-2`}
            >
              <LockKeyhole size={16} />
              {change.isPending ? "Updating..." : "Update password"}
            </button>
          )}
        </form>
      </section>
      <section
        className="rounded-2xl border border-red-200 bg-emmac-paper p-5 sm:p-7"
        aria-labelledby="close-heading"
      >
        <h2 id="close-heading" className="font-emmac-display text-2xl text-emmac-berry">
          Close your account
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-emmac-muted">
          Closing removes your profile details and saved addresses, and signs you out. Existing
          order records remain for fulfilment and accounting. You must finish or cancel active
          orders first.
        </p>
        {passwordless ? (
          <a
            href="#password-heading"
            className="mt-5 inline-flex text-sm font-semibold text-emmac-berry underline underline-offset-4"
          >
            Set a password to close your account
          </a>
        ) : !closeOpen ? (
          <button
            type="button"
            onClick={() => setCloseOpen(true)}
            className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-red-700 underline underline-offset-4"
          >
            <Trash2 size={16} /> Close account
          </button>
        ) : (
          <form
            className="mt-5 rounded-xl bg-red-50 p-4"
            onSubmit={(event) => {
              event.preventDefault();
              if (closePhrase === "CLOSE") close.mutate();
            }}
          >
            <p className="text-sm font-semibold text-red-800">
              This cannot be undone. Type CLOSE and enter your password to continue.
            </p>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <label className="text-sm font-semibold text-emmac-ink">
                Type CLOSE
                <input
                  className={inputClass}
                  autoComplete="off"
                  required
                  value={closePhrase}
                  onChange={(event) => setClosePhrase(event.target.value)}
                />
              </label>
              <label className="text-sm font-semibold text-emmac-ink">
                Password
                <input
                  className={inputClass}
                  type="password"
                  autoComplete="current-password"
                  required
                  value={closePassword}
                  onChange={(event) => setClosePassword(event.target.value)}
                />
              </label>
            </div>
            {close.isError && (
              <p role="alert" className="mt-3 text-sm text-red-700">
                {close.error.message}
              </p>
            )}
            <div className="mt-4 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => {
                  setCloseOpen(false);
                  setClosePhrase("");
                  setClosePassword("");
                  close.reset();
                }}
                className="rounded-lg border border-emmac-line bg-white px-4 py-2.5 text-sm font-semibold text-emmac-ink"
              >
                Keep my account
              </button>
              <button
                type="submit"
                disabled={close.isPending || closePhrase !== "CLOSE"}
                className="rounded-lg bg-red-700 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50"
              >
                {close.isPending ? "Closing..." : "Close my account"}
              </button>
            </div>
          </form>
        )}
      </section>
    </div>
  );
}
