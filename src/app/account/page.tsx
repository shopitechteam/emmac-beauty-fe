"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { MobileAppBar } from "@/components/mobile-app-bar";
import { AccountAuth } from "@/components/account/account-auth";
import { AccountDashboard } from "@/components/account/account-dashboard";
import { AccountMenu, accountSections } from "@/components/account/account-menu";
import { ApiError, getSession, sessionRequest } from "@/lib/client-api";
import type { AccountUser } from "@/lib/types";

export default function AccountPage() {
  return (
    <Suspense
      fallback={
        <>
          <MobileAppBar title="Profile" backHref="/" />
          <AccountLoading />
        </>
      }
    >
      <AccountContent />
    </Suspense>
  );
}

function AccountLoading() {
  return (
    <div className="container py-20 text-center text-emmac-muted" role="status">
      Checking your account...
    </div>
  );
}

function AccountContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const requestedTab = searchParams.get("tab");
  const section = accountSections.find(({ id }) => id === requestedTab);
  const tab = section?.id ?? "overview";
  const next = searchParams.get("next");
  const showGuestMenu = tab === "overview" && requestedTab !== "sign-in" && next !== "/checkout";
  const client = useQueryClient();
  const [notice, setNotice] = useState("");
  const {
    data: user,
    isPending,
    isError,
    error,
    refetch,
  } = useQuery({ queryKey: ["me"], queryFn: () => getSession<AccountUser | null>(), retry: false });
  const signInReturn = next === "/checkout" || next === "/routine" ? next : undefined;
  const returningTo = !user ? signInReturn : undefined;
  const rootView = !section && (user || showGuestMenu);
  const appBar = (
    <MobileAppBar
      title={rootView ? "Profile" : user || isPending ? (section?.label ?? "Profile") : "Sign in"}
      backHref={returningTo ?? (rootView ? "/" : "/account")}
      backLabel={
        returningTo === "/routine"
          ? "Back to Skin Guide"
          : returningTo
            ? "Back to checkout"
            : rootView
              ? "Back"
              : "Back to profile"
      }
      backToParent={!rootView}
    />
  );
  const authenticated = (account: AccountUser) => {
    setNotice("");
    client.setQueryData(["me"], account);
    client.invalidateQueries({ queryKey: ["cart"] });
    if (signInReturn) router.push(signInReturn);
    else if (requestedTab === "sign-in") router.replace("/account");
    else router.refresh();
  };
  const signedOut = async (message = "") => {
    await sessionRequest("logout", {});
    client.setQueryData(["me"], null);
    client.removeQueries({ queryKey: ["my-orders"] });
    client.removeQueries({ queryKey: ["addresses"] });
    client.invalidateQueries({ queryKey: ["cart"] });
    setNotice(message);
    if (requestedTab || next) router.replace(message ? "/account?tab=sign-in" : "/account");
    router.refresh();
  };
  if (isPending)
    return (
      <>
        {appBar}
        <AccountLoading />
      </>
    );
  if (isError && !(error instanceof ApiError && error.status === 401))
    return (
      <>
        {appBar}
        <div className="container py-20">
          <div className="mx-auto max-w-lg rounded-2xl border border-emmac-line bg-emmac-paper p-8 text-center">
            <h2 className="font-emmac-display text-3xl text-emmac-berry">
              We couldn&apos;t load your account.
            </h2>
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
      </>
    );
  return (
    <>
      {appBar}
      {user ? (
        <AccountDashboard tab={tab} user={user} onSignedOut={signedOut} />
      ) : (
        <>
          {showGuestMenu && (
            <div className="account-mobile-only">
              <AccountMenu />
            </div>
          )}
          <div className={showGuestMenu ? "account-desktop-only" : undefined}>
            <AccountAuth onAuthenticated={authenticated} notice={notice} />
          </div>
        </>
      )}
    </>
  );
}
