import Link from "next/link";
import {
  Bell,
  ChevronRight,
  CircleHelp,
  LogOut,
  MapPin,
  Package,
  ShieldCheck,
  UserRound,
} from "lucide-react";
import { badgeText, useUnreadCount } from "@/lib/notifications";
import type { AccountUser } from "@/lib/types";

const sections = [
  {
    id: "orders",
    label: "My orders",
    description: "Track orders and view purchases",
    icon: Package,
  },
  {
    id: "notifications",
    label: "Notifications",
    description: "Order updates and back-in-stock news",
    icon: Bell,
  },
  {
    id: "addresses",
    label: "Saved addresses",
    description: "Manage your delivery addresses",
    icon: MapPin,
  },
  {
    id: "profile",
    label: "Personal details",
    description: "Update your name and phone",
    icon: UserRound,
  },
  {
    id: "security",
    label: "Password & security",
    description: "Manage your password and account",
    icon: ShieldCheck,
  },
] as const;

export type AccountTab = "overview" | (typeof sections)[number]["id"];
export const accountSections = sections;

export function accountHref(tab: AccountTab) {
  return tab === "overview" ? "/account" : `/account?tab=${tab}`;
}

const rowClass =
  "flex min-h-16 w-full items-center gap-3.5 px-3.5 py-2.5 text-left hover:bg-emmac-pale/45 active:bg-emmac-pale focus-visible:outline-offset-[-3px]";
const iconClass =
  "grid size-10 shrink-0 place-items-center rounded-xl bg-emmac-pale text-emmac-berry";
const listClass = "divide-y divide-emmac-line rounded-2xl border border-emmac-line bg-emmac-paper";

export function UnreadBadge({ count }: { count: number }) {
  if (!count) return null;
  return (
    <span className="min-w-6 shrink-0 rounded-full bg-emmac-rose px-1.5 py-0.5 text-center text-xs font-bold text-white">
      {badgeText(count)}
      <span className="sr-only"> unread</span>
    </span>
  );
}

export function AccountMenu({
  user,
  onSignOut,
  signingOut,
  signOutError,
}: {
  user?: AccountUser;
  onSignOut?: () => void;
  signingOut?: boolean;
  signOutError?: string;
}) {
  const unread = useUnreadCount(user);
  const name = user && [user.firstName, user.lastName].filter(Boolean).join(" ");
  const initials =
    user &&
    (`${user.firstName?.[0] ?? ""}${user.lastName?.[0] ?? ""}` || user.email[0])?.toUpperCase();
  const groups = [
    { label: "Shopping", entries: sections.slice(0, 3) },
    { label: "Account settings", entries: sections.slice(3) },
  ];

  return (
    <div className="container pt-4 pb-7">
      <div className="flex items-center gap-3 rounded-2xl border border-emmac-line bg-emmac-paper p-3.5">
        <span
          className="grid size-11 shrink-0 place-items-center rounded-full bg-emmac-pale text-base font-semibold text-emmac-berry"
          aria-hidden="true"
        >
          {user ? initials : <UserRound size={22} />}
        </span>
        <div className="min-w-0 flex-1">
          <p className="wrap-anywhere text-sm font-semibold text-emmac-ink">
            {name || (user ? "Your account" : "Welcome to Emmac")}
          </p>
          {user && <p className="mt-0.5 wrap-anywhere text-sm text-emmac-muted">{user.email}</p>}
        </div>
        {!user && (
          <Link
            href="/account?tab=sign-in"
            className="inline-flex min-h-11 shrink-0 items-center rounded-lg bg-emmac-berry px-3.5 text-sm font-bold text-white active:bg-emmac-rose"
          >
            Sign in
          </Link>
        )}
      </div>

      <nav aria-label="Profile menu" className="mt-5 space-y-4">
        {groups.map(({ label, entries }) => (
          <div key={label}>
            <h2 className="mb-2 px-1 font-emmac-body text-sm font-bold tracking-normal text-emmac-ink">
              {label}
            </h2>
            <ul className={listClass}>
              {entries.map(({ id, label, description, icon: Icon }) => (
                <li key={id}>
                  <Link href={accountHref(id)} className={rowClass}>
                    <span className={iconClass}>
                      <Icon size={20} aria-hidden="true" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-semibold text-emmac-ink">{label}</span>
                      <span className="mt-0.5 block text-xs text-emmac-muted">{description}</span>
                    </span>
                    {id === "notifications" && <UnreadBadge count={unread} />}
                    <ChevronRight
                      size={17}
                      className="shrink-0 text-emmac-rose"
                      aria-hidden="true"
                    />
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
        <div>
          <h2 className="mb-2 px-1 font-emmac-body text-sm font-bold tracking-normal text-emmac-ink">
            Support
          </h2>
          <ul className={listClass}>
            <li>
              <Link href="/faq" className={rowClass}>
                <span className={iconClass}>
                  <CircleHelp size={20} aria-hidden="true" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-semibold text-emmac-ink">Help & FAQs</span>
                  <span className="mt-0.5 block text-xs text-emmac-muted">
                    Delivery, payments and orders
                  </span>
                </span>
                <ChevronRight size={17} className="shrink-0 text-emmac-rose" aria-hidden="true" />
              </Link>
            </li>
          </ul>
        </div>
      </nav>
      {onSignOut && (
        <button
          type="button"
          onClick={onSignOut}
          disabled={signingOut}
          className="mt-4 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-emmac-line bg-emmac-paper px-4 text-sm font-semibold text-emmac-rose active:bg-emmac-pale"
        >
          <LogOut size={17} aria-hidden="true" /> {signingOut ? "Signing out..." : "Sign out"}
        </button>
      )}
      {signOutError && (
        <p className="mt-2 text-sm text-emmac-berry" role="alert">
          {signOutError}
        </p>
      )}
    </div>
  );
}
