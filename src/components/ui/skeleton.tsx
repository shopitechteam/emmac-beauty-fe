"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";

/** Keeps components drawn with sample data from asking the API for anything. */
const idleClient = new QueryClient();
const defaults = idleClient.defaultQueryOptions.bind(idleClient);
idleClient.defaultQueryOptions = ((options: Parameters<typeof defaults>[0]) => ({
  ...defaults(options),
  enabled: false,
})) as typeof idleClient.defaultQueryOptions;

/**
 * The loading state of whatever it wraps. Give the real component sample data
 * from `lib/samples` and wrap it: while `loading`, its text and pictures are
 * drawn as soft bars (see `.skeleton` in globals.css). Because it is the real
 * component, nothing moves when the data arrives, and a redesign needs no
 * second drawing here.
 */
export function Skeleton({
  loading = true,
  label,
  children,
}: {
  loading?: boolean;
  /** Read out by screen readers, e.g. "Loading your orders". */
  label: string;
  children: ReactNode;
}) {
  if (!loading) return children;
  return (
    <>
      <span role="status" className="sr-only">
        {label}
      </span>
      <div className="skeleton" aria-hidden="true" inert>
        <QueryClientProvider client={idleClient}>{children}</QueryClientProvider>
      </div>
    </>
  );
}
