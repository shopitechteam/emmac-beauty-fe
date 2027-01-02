"use client";

import Image from "next/image";
import { useState } from "react";
import { ArrowRight, Eye, EyeOff, MapPin, PackageCheck } from "lucide-react";
import { useMutation } from "@tanstack/react-query";
import { LogoMark } from "@/components/logo";
import { ApiError, sessionRequest } from "@/lib/client-api";
import type { AccountUser } from "@/lib/types";
import { GoogleButton } from "./google-button";

const inputClass =
  "mt-2 min-h-12 w-full rounded-xl border border-emmac-line bg-white px-4 text-sm text-emmac-ink outline-none placeholder:text-emmac-muted/75 focus:border-emmac-rose focus:ring-2 focus:ring-emmac-rose/15";
const labelClass = "block text-sm font-semibold text-emmac-ink";

export function AccountAuth({
  onAuthenticated,
  notice,
}: {
  onAuthenticated: (user: AccountUser) => void;
  notice?: string;
}) {
  const [mode, setMode] = useState<"login" | "register">("login");
  const [form, setForm] = useState({
    firstName: "",
    lastName: "",
    email: "",
    password: "",
    confirm: "",
  });
  const [showPassword, setShowPassword] = useState(false);
  const [link, setLink] = useState<{ idToken: string; password: string }>();
  const register = mode === "register";
  const mismatch = register && form.confirm !== form.password;

  const emailSignIn = useMutation({
    mutationFn: () =>
      sessionRequest<{ user: AccountUser }>(mode, {
        firstName: form.firstName.trim(),
        lastName: form.lastName.trim(),
        email: form.email.trim(),
        password: form.password,
      }),
    onSuccess: (data) => onAuthenticated(data.user),
  });
  const google = useMutation({
    mutationFn: ({ idToken, password }: { idToken: string; password?: string }) =>
      sessionRequest<{ user: AccountUser }>("google", { idToken, password }),
    onSuccess: (data) => onAuthenticated(data.user),
    onError: (error, input) => {
      if (error instanceof ApiError && error.code === "GOOGLE_LINK_PASSWORD_REQUIRED")
        setLink({ idToken: input.idToken, password: "" });
    },
  });
  const busy = emailSignIn.isPending || google.isPending;
  const googleError =
    google.error instanceof ApiError && google.error.code === "GOOGLE_LINK_PASSWORD_REQUIRED"
      ? undefined
      : google.error?.message;

  function switchMode() {
    setMode(register ? "login" : "register");
    setShowPassword(false);
    setForm({ ...form, password: "", confirm: "" });
    emailSignIn.reset();
    google.reset();
  }

  return (
    <div className="container max-w-6xl py-6 sm:py-10 lg:py-14">
      <div className="grid overflow-hidden rounded-[1.75rem] border border-emmac-line bg-emmac-paper shadow-[0_20px_60px_rgb(107_38_62/0.08)] lg:grid-cols-[1fr_1.1fr]">
        <aside className="relative hidden min-h-168 flex-col justify-end overflow-hidden bg-emmac-pale lg:flex">
          <Image
            src="/images/skin-shelf.webp"
            alt=""
            fill
            sizes="(min-width: 1024px) 520px, 0px"
            className="object-cover object-[50%_40%]"
          />
          <div className="absolute inset-0 bg-linear-to-t from-[#361622] via-[#5a2431]/25 to-transparent" />
          <div className="relative max-w-md p-9 text-white xl:p-12">
            <p className="font-emmac-display text-4xl leading-[1.06] xl:text-5xl">
              Your beauty routine starts here.
            </p>
            <div className="mt-6 flex flex-wrap gap-x-5 gap-y-2 text-sm font-semibold text-white/90">
              <span className="inline-flex items-center gap-2">
                <PackageCheck size={17} aria-hidden /> Track orders
              </span>
              <span className="inline-flex items-center gap-2">
                <MapPin size={17} aria-hidden /> Save delivery addresses
              </span>
            </div>
          </div>
        </aside>

        <div className="flex min-w-0 items-center justify-center px-5 py-8 sm:px-10 sm:py-11 lg:px-14">
          <div className="w-full max-w-100">
            <LogoMark className="size-11 [--logo-ink:var(--berry)] [--logo-spark:var(--rose)] [--logo-tile:var(--pale)]" />
            <h1 className="mt-5 font-emmac-display text-[clamp(2.2rem,4vw,3.25rem)] leading-[1.05] tracking-tight text-emmac-berry">
              {link ? "Link your account" : register ? "Create your account" : "Welcome back"}
            </h1>
            <p className="mt-3 text-sm leading-6 text-emmac-muted">
              {link
                ? "Confirm your Emmac password once to keep your orders, addresses, and Beauty Advisor chats together."
                : register
                  ? "Save your details and find your orders in one place."
                  : "Sign in to your Emmac Beauty account."}
            </p>
            {notice && (
              <p
                className="mt-5 rounded-xl bg-emmac-pale px-4 py-3 text-sm text-emmac-berry"
                role="status"
              >
                {notice}
              </p>
            )}

            {link ? (
              <form
                className="mt-7 grid gap-4"
                onSubmit={(event) => {
                  event.preventDefault();
                  if (!busy) google.mutate(link);
                }}
              >
                <label className={labelClass}>
                  Emmac password
                  <input
                    className={inputClass}
                    required
                    type="password"
                    autoComplete="current-password"
                    value={link.password}
                    onChange={(event) => setLink({ ...link, password: event.target.value })}
                  />
                </label>
                {googleError && (
                  <p role="alert" className="text-sm text-red-700">
                    {googleError}
                  </p>
                )}
                <button
                  type="submit"
                  className="button button-dark w-full justify-center rounded-full"
                  disabled={busy}
                >
                  {busy ? "Linking…" : "Link Google and sign in"}
                </button>
                <button
                  type="button"
                  className="justify-self-center text-sm font-semibold text-emmac-berry underline underline-offset-4"
                  disabled={busy}
                  onClick={() => {
                    setLink(undefined);
                    google.reset();
                  }}
                >
                  Back to sign in
                </button>
              </form>
            ) : (
              <>
                <div className="mt-7">
                  <GoogleButton
                    disabled={busy}
                    onCredential={(idToken) => google.mutate({ idToken })}
                  />
                  {google.isPending && (
                    <p className="mt-2 text-sm text-emmac-muted" role="status">
                      Signing in with Google…
                    </p>
                  )}
                  {googleError && (
                    <p className="mt-2 text-sm text-red-700" role="alert">
                      {googleError}
                    </p>
                  )}
                </div>
                <div className="my-6 flex items-center gap-4 text-xs text-emmac-muted before:h-px before:flex-1 before:bg-emmac-line after:h-px after:flex-1 after:bg-emmac-line">
                  or continue with email
                </div>

                <form
                  className="grid gap-4"
                  onSubmit={(event) => {
                    event.preventDefault();
                    if (!mismatch && !busy) emailSignIn.mutate();
                  }}
                >
                  {register && (
                    <div className="grid grid-cols-2 gap-3">
                      <label className={labelClass}>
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
                      <label className={labelClass}>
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
                  )}
                  <label className={labelClass}>
                    Email address
                    <input
                      className={inputClass}
                      required
                      type="email"
                      autoComplete="email"
                      placeholder="you@example.com"
                      value={form.email}
                      onChange={(event) => setForm({ ...form, email: event.target.value })}
                    />
                  </label>
                  <label className={labelClass}>
                    Password
                    <span className="relative block">
                      <input
                        className={`${inputClass} pr-13`}
                        required
                        minLength={register ? 8 : undefined}
                        type={showPassword ? "text" : "password"}
                        autoComplete={register ? "new-password" : "current-password"}
                        value={form.password}
                        onChange={(event) => setForm({ ...form, password: event.target.value })}
                      />
                      <button
                        type="button"
                        className="absolute right-1 top-2 grid size-12 place-items-center text-emmac-muted hover:text-emmac-rose"
                        aria-label={showPassword ? "Hide password" : "Show password"}
                        onClick={() => setShowPassword(!showPassword)}
                      >
                        {showPassword ? (
                          <EyeOff size={18} aria-hidden />
                        ) : (
                          <Eye size={18} aria-hidden />
                        )}
                      </button>
                    </span>
                  </label>
                  {register && (
                    <>
                      <label className={labelClass}>
                        Confirm password
                        <input
                          className={inputClass}
                          required
                          minLength={8}
                          type={showPassword ? "text" : "password"}
                          autoComplete="new-password"
                          value={form.confirm}
                          onChange={(event) => setForm({ ...form, confirm: event.target.value })}
                        />
                      </label>
                      <p className="text-xs text-emmac-muted">
                        Use at least 8 characters, including uppercase, lowercase and a number.
                      </p>
                      {mismatch && form.confirm && (
                        <p role="alert" className="text-sm text-red-700">
                          Passwords do not match.
                        </p>
                      )}
                    </>
                  )}
                  {emailSignIn.isError && (
                    <p role="alert" className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">
                      {emailSignIn.error.message}
                    </p>
                  )}
                  <button
                    type="submit"
                    disabled={busy || mismatch}
                    className="button button-dark mt-1 w-full justify-center gap-2 rounded-full disabled:opacity-60"
                  >
                    {emailSignIn.isPending
                      ? "Please wait…"
                      : register
                        ? "Create account"
                        : "Sign in"}{" "}
                    <ArrowRight size={17} aria-hidden />
                  </button>
                </form>
                <p className="mt-6 text-center text-sm text-emmac-muted">
                  {register ? "Already have an account?" : "New to Emmac?"}{" "}
                  <button
                    type="button"
                    onClick={switchMode}
                    disabled={busy}
                    className="font-bold text-emmac-berry underline underline-offset-4"
                  >
                    {register ? "Sign in" : "Create an account"}
                  </button>
                </p>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
