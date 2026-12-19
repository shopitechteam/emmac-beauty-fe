"use client";
import Link from "next/link";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { apiRequest, getSession, sessionRequest } from "@/lib/client-api";
import { money } from "@/lib/site";
import type { AuthData, OrderSummary, Page } from "@/lib/types";
type User = AuthData["user"];
function OrderHistory() {
  const { data, isPending } = useQuery({
    queryKey: ["my-orders"],
    queryFn: () => apiRequest<Page<OrderSummary>>("orders"),
  });
  return (
    <div className="account-orders">
      <span className="eyebrow">Your orders</span>
      <h2>Recent beauty finds</h2>
      {isPending ? (
        <p>Loading your orders...</p>
      ) : data?.items.length ? (
        <div>
          {data.items.map((order) => (
            <Link className="account-order" href={`/orders/${order.reference}`} key={order.id}>
              <span>
                <strong>{order.reference}</strong>
                <small>
                  {new Date(order.createdAt).toLocaleDateString("en-KE", {
                    day: "numeric",
                    month: "short",
                    year: "numeric",
                  })}{" "}
                  · {order.status}
                </small>
              </span>
              <strong>{money(order.total)}</strong>
            </Link>
          ))}
        </div>
      ) : (
        <p>Your first order will appear here.</p>
      )}
    </div>
  );
}
export default function AccountPage() {
  const router = useRouter();
  const [mode, setMode] = useState<"login" | "register">("login");
  const {
    data: user,
    refetch,
    isPending: checkingSession,
  } = useQuery({
    queryKey: ["me"],
    queryFn: () => getSession<User>(),
    retry: false,
  });
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const submit = useMutation({
    mutationFn: () =>
      sessionRequest<{ user: User }>(mode, { email, password, firstName, lastName }),
    onSuccess: () => {
      refetch();
      if (new URLSearchParams(window.location.search).get("next") === "/checkout") {
        router.push("/checkout");
      } else {
        router.refresh();
      }
    },
  });
  const logout = useMutation({
    mutationFn: () => sessionRequest("logout", {}),
    onSuccess: () => {
      refetch();
      router.refresh();
    },
  });
  return (
    <>
      <div className="page-intro">
        <div className="container">
          <span className="eyebrow">Your Emmac space</span>
          <h1>
            Lovely to <em>see you.</em>
          </h1>
          <p>Your orders and favourites start here.</p>
        </div>
      </div>
      <section className="section container account-section">
        {checkingSession ? (
          <p className="loading-line">Checking your account...</p>
        ) : user ? (
          <div className="account-profile">
            <div className="account-card">
              <span className="eyebrow">Welcome back</span>
              <h2>{user.firstName || user.email.split("@")[0]}</h2>
              <p>Signed in as {user.email}</p>
              <div className="account-actions">
                <Link href="/shop" className="button button-dark">
                  Continue shopping
                </Link>
                <button className="button button-outline" onClick={() => logout.mutate()}>
                  Sign out
                </button>
              </div>
            </div>
            <OrderHistory />
          </div>
        ) : (
          <div className="account-card">
            <span className="eyebrow">{mode === "login" ? "Welcome back" : "Join Emmac"}</span>
            <h2>{mode === "login" ? "Sign in to your account" : "Create your account"}</h2>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                submit.mutate();
              }}
              className="form-stack"
            >
              {mode === "register" && (
                <div className="two-fields">
                  <label>
                    First name
                    <input
                      autoComplete="given-name"
                      value={firstName}
                      onChange={(e) => setFirstName(e.target.value)}
                    />
                  </label>
                  <label>
                    Last name
                    <input
                      autoComplete="family-name"
                      value={lastName}
                      onChange={(e) => setLastName(e.target.value)}
                    />
                  </label>
                </div>
              )}
              <label>
                Email address
                <input
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </label>
              <label>
                Password
                <input
                  type="password"
                  autoComplete={mode === "login" ? "current-password" : "new-password"}
                  required
                  minLength={8}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </label>
              {mode === "register" && (
                <small>
                  Use at least eight characters with uppercase, lowercase, and a number.
                </small>
              )}
              {submit.isError && (
                <p role="alert" className="form-error">
                  {submit.error.message}
                </p>
              )}
              <button className="button button-dark full-width" disabled={submit.isPending}>
                {submit.isPending
                  ? "One moment..."
                  : mode === "login"
                    ? "Sign in"
                    : "Create account"}
              </button>
            </form>
            <button
              className="switch-mode"
              onClick={() => {
                setMode(mode === "login" ? "register" : "login");
                submit.reset();
              }}
            >
              {mode === "login"
                ? "New here? Create an account"
                : "Already have an account? Sign in"}
            </button>
          </div>
        )}
      </section>
    </>
  );
}
