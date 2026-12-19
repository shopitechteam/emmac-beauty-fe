"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { AccountAuth } from "@/components/account/account-auth";
import { AccountDashboard } from "@/components/account/account-dashboard";
import { ApiError, getSession, sessionRequest } from "@/lib/client-api";
import type { AccountUser } from "@/lib/types";

export default function AccountPage() {
  const router = useRouter();
  const client = useQueryClient();
  const [notice, setNotice] = useState("");
  const {
    data: user,
    isPending,
    isError,
    error,
    refetch,
  } = useQuery({ queryKey: ["me"], queryFn: () => getSession<AccountUser | null>(), retry: false });
  const authenticated = (account: AccountUser) => {
    setNotice("");
    client.setQueryData(["me"], account);
    client.invalidateQueries({ queryKey: ["cart"] });
    const next = new URLSearchParams(window.location.search).get("next");
    if (next === "/checkout") router.push(next);
    else router.refresh();
  };
  const signedOut = async (message = "") => {
    await sessionRequest("logout", {});
    client.setQueryData(["me"], null);
    client.removeQueries({ queryKey: ["my-orders"] });
    client.removeQueries({ queryKey: ["addresses"] });
    client.invalidateQueries({ queryKey: ["cart"] });
    setNotice(message);
    router.refresh();
  };
  if (isPending)
    return (
      <div className="container py-20 text-center text-emmac-muted" role="status">
        Checking your account...
      </div>
    );
  if (isError && !(error instanceof ApiError && error.status === 401))
    return (
      <div className="container py-20">
        <div className="mx-auto max-w-lg rounded-2xl border border-emmac-line bg-emmac-paper p-8 text-center">
          <h1 className="font-emmac-display text-3xl text-emmac-berry">
            We couldn&apos;t load your account
          </h1>
          <p className="mt-3 text-sm text-emmac-muted">{error.message}</p>
          <button
            type="button"
            onClick={() => refetch()}
            className="mt-6 rounded-lg bg-emmac-berry px-5 py-2.5 text-sm font-semibold text-white"
          >
            Try again
          </button>
        </div>
      </div>
    );
  return user ? (
    <AccountDashboard user={user} onSignedOut={signedOut} />
  ) : (
    <AccountAuth onAuthenticated={authenticated} notice={notice} />
  );
}
