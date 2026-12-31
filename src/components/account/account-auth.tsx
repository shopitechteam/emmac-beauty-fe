"use client";

import Image from "next/image";
import { useState } from "react";
import { Eye, EyeOff, LockKeyhole, MapPin, PackageCheck } from "lucide-react";
import { useMutation } from "@tanstack/react-query";
import { sessionRequest } from "@/lib/client-api";
import type { AccountUser } from "@/lib/types";

const inputClass =
  "mt-1.5 w-full rounded-lg border border-emmac-line bg-white px-3.5 py-3 text-sm text-emmac-ink outline-none focus:border-emmac-rose focus:ring-2 focus:ring-emmac-rose/15";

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
  const submit = useMutation({
    mutationFn: () =>
      sessionRequest<{ user: AccountUser }>(mode, {
        firstName: form.firstName.trim(),
        lastName: form.lastName.trim(),
        email: form.email.trim(),
        password: form.password,
      }),
    onSuccess: (data) => onAuthenticated(data.user),
  });
  const mismatch = mode === "register" && form.confirm !== form.password;
  return (
    <div className="account-auth container grid gap-6 py-8 lg:grid-cols-[0.9fr_1.1fr] lg:gap-10 lg:py-14">
      <div className="account-desktop-only overflow-hidden rounded-2xl border border-emmac-line bg-emmac-pale">
        <div className="px-7 pt-8 sm:px-10 sm:pt-10">
          <p className="text-xs font-bold uppercase tracking-[0.17em] text-emmac-rose">
            Your Emmac space
          </p>
          <h1 className="mt-3 font-emmac-display text-[clamp(2.2rem,3.5vw,3.5rem)] leading-tight text-emmac-berry">
            Beauty shopping feels better when it&apos;s yours.
          </h1>
          <p className="mt-4 max-w-lg text-base leading-relaxed text-emmac-ink">
            Sign in to check your orders, save delivery addresses and keep your details ready for
            next time.
          </p>
          <div className="mt-6 grid gap-2.5 text-sm font-medium text-emmac-ink sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
            <span className="flex items-center gap-2">
              <PackageCheck size={18} className="text-emmac-rose" />
              Track your orders
            </span>
            <span className="flex items-center gap-2">
              <MapPin size={18} className="text-emmac-rose" />
              Faster Kenyan delivery details
            </span>
          </div>
        </div>
        <div className="relative mt-8 h-52 sm:h-64 lg:h-72">
          <Image
            src="/images/hero.jpg"
            alt="Emmac beauty collection"
            fill
            sizes="(max-width: 1024px) 100vw, 45vw"
            className="object-cover object-[65%_center]"
          />
        </div>
      </div>
      <div className="flex items-center">
        <div className="w-full rounded-2xl border border-emmac-line bg-emmac-paper px-6 py-8 sm:px-10 sm:py-10">
          <div
            className="flex w-fit rounded-lg bg-emmac-pale p-1"
            role="group"
            aria-label="Account access"
          >
            <button
              type="button"
              onClick={() => {
                setMode("login");
                submit.reset();
              }}
              className={`min-h-11 rounded-md px-4 py-2 text-sm font-semibold ${mode === "login" ? "bg-white text-emmac-berry shadow-sm" : "text-emmac-muted"}`}
            >
              Sign in
            </button>
            <button
              type="button"
              onClick={() => {
                setMode("register");
                submit.reset();
              }}
              className={`min-h-11 rounded-md px-4 py-2 text-sm font-semibold ${mode === "register" ? "bg-white text-emmac-berry shadow-sm" : "text-emmac-muted"}`}
            >
              Create account
            </button>
          </div>
          <h2 className="mt-7 font-emmac-display text-3xl text-emmac-berry sm:text-4xl">
            {mode === "login" ? "Welcome back" : "Join Emmac"}
          </h2>
          <p className="mt-2 text-sm text-emmac-muted">
            {mode === "login"
              ? "Sign in to manage your orders and details."
              : "Create an account for easier beauty shopping."}
          </p>
          {notice && (
            <p
              role="status"
              className="mt-5 rounded-lg bg-emmac-pale px-4 py-3 text-sm text-emmac-berry"
            >
              {notice}
            </p>
          )}
          <form
            className="mt-7 grid gap-4"
            onSubmit={(event) => {
              event.preventDefault();
              if (!mismatch) submit.mutate();
            }}
          >
            {mode === "register" && (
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
            )}
            <label className="text-sm font-semibold text-emmac-ink">
              Email address
              <input
                className={inputClass}
                required
                type="email"
                autoComplete="email"
                value={form.email}
                onChange={(event) => setForm({ ...form, email: event.target.value })}
              />
            </label>
            <label className="text-sm font-semibold text-emmac-ink">
              Password
              <span className="relative block">
                <input
                  className={`${inputClass} pr-12`}
                  required
                  minLength={8}
                  type={showPassword ? "text" : "password"}
                  autoComplete={mode === "login" ? "current-password" : "new-password"}
                  value={form.password}
                  onChange={(event) => setForm({ ...form, password: event.target.value })}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute right-1 top-px grid size-11 place-items-center text-emmac-muted hover:text-emmac-rose"
                >
                  {showPassword ? <EyeOff size={19} /> : <Eye size={19} />}
                </button>
              </span>
            </label>
            {mode === "register" && (
              <>
                <label className="text-sm font-semibold text-emmac-ink">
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
            {submit.isError && (
              <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
                {submit.error.message}
              </p>
            )}
            <button
              disabled={submit.isPending || Boolean(mismatch)}
              className="mt-1 flex min-h-12 items-center justify-center gap-2 rounded-lg bg-emmac-berry px-5 py-3 text-sm font-bold text-white hover:bg-emmac-rose disabled:opacity-50"
            >
              <LockKeyhole size={17} />
              {submit.isPending
                ? "Please wait..."
                : mode === "login"
                  ? "Sign in"
                  : "Create account"}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
