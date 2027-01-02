"use client";

import Link from "next/link";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, MapPin, Pencil, Plus, Trash2 } from "lucide-react";
import { CountyField, StreetField } from "@/components/address-fields";
import { Skeleton } from "@/components/ui/skeleton";
import { sampleAddresses } from "@/lib/samples";
import { apiRequest } from "@/lib/client-api";
import type { SavedAddress } from "@/lib/types";
import { accountHref } from "./account-menu";

type Draft = Omit<SavedAddress, "id">;
const blank: Draft = {
  label: "Home",
  firstName: "",
  lastName: "",
  phone: "",
  addressLine: "",
  town: "",
  county: "",
  isDefault: false,
};
const inputClass =
  "mt-1.5 w-full rounded-lg border border-emmac-line bg-white px-3.5 py-2.5 text-sm text-emmac-ink outline-none focus:border-emmac-rose focus:ring-2 focus:ring-emmac-rose/15";

export function AddressBook({ compact = false }: { compact?: boolean }) {
  const client = useQueryClient();
  const [editing, setEditing] = useState<string | "new" | null>(null);
  const [draft, setDraft] = useState<Draft>(blank);
  const [deleting, setDeleting] = useState<string | null>(null);
  const [notice, setNotice] = useState("");
  const { data, isPending, isError, refetch } = useQuery({
    queryKey: ["addresses"],
    queryFn: () => apiRequest<SavedAddress[]>("auth/addresses"),
  });
  const addresses = [...(data ?? (isPending ? sampleAddresses : []))].sort(
    (a, b) => Number(b.isDefault) - Number(a.isDefault),
  );
  const save = useMutation({
    mutationFn: () =>
      apiRequest<SavedAddress>(editing === "new" ? "auth/addresses" : `auth/addresses/${editing}`, {
        method: editing === "new" ? "POST" : "PATCH",
        body: JSON.stringify(draft),
      }),
    onSuccess: async () => {
      await client.invalidateQueries({ queryKey: ["addresses"] });
      setEditing(null);
      setNotice("Address saved.");
    },
  });
  const remove = useMutation({
    mutationFn: (id: string) =>
      apiRequest<{ deleted: boolean }>(`auth/addresses/${id}`, { method: "DELETE" }),
    onSuccess: async () => {
      await client.invalidateQueries({ queryKey: ["addresses"] });
      setDeleting(null);
      setNotice("Address removed.");
    },
  });
  const makeDefault = useMutation({
    mutationFn: (address: SavedAddress) =>
      apiRequest<SavedAddress>(`auth/addresses/${address.id}`, {
        method: "PATCH",
        body: JSON.stringify({ ...address, isDefault: true }),
      }),
    onSuccess: async () => {
      await client.invalidateQueries({ queryKey: ["addresses"] });
      setNotice("Default address updated.");
    },
  });
  const add = () => {
    setDraft({ ...blank, isDefault: addresses.length === 0 });
    setEditing("new");
    setNotice("");
    save.reset();
  };
  const edit = (address: SavedAddress) => {
    setDraft({
      label: address.label,
      firstName: address.firstName,
      lastName: address.lastName,
      phone: address.phone,
      addressLine: address.addressLine,
      town: address.town,
      county: address.county,
      isDefault: address.isDefault,
    });
    setEditing(address.id);
    setNotice("");
    save.reset();
  };
  return (
    <section
      className="rounded-2xl border border-emmac-line bg-emmac-paper p-5 sm:p-7"
      aria-labelledby="addresses-heading"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-emmac-rose">
            Ready for your next order
          </p>
          <h2
            id="addresses-heading"
            className="mt-1 font-emmac-display text-2xl text-emmac-berry sm:text-3xl"
          >
            Saved addresses
          </h2>
          <p className="mt-1.5 text-sm text-emmac-muted">
            Addresses you use at checkout are saved here. You can keep up to 10.
          </p>
        </div>
        {compact ? (
          <Link
            href={accountHref("addresses")}
            className="text-sm font-semibold text-emmac-rose underline underline-offset-4"
          >
            Manage addresses
          </Link>
        ) : (
          <button
            type="button"
            onClick={add}
            disabled={addresses.length >= 10}
            className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-emmac-berry px-4 text-sm font-semibold text-white hover:bg-emmac-rose disabled:opacity-50"
          >
            <Plus size={16} /> Add address
          </button>
        )}
      </div>
      {notice && (
        <p
          role="status"
          className="mt-5 rounded-lg bg-emmac-pale px-3 py-2 text-sm text-emmac-berry"
        >
          {notice}
        </p>
      )}
      {isError ? (
        <div className="mt-6 rounded-lg bg-red-50 p-4 text-sm text-red-700">
          Could not load addresses.{" "}
          <button type="button" onClick={() => refetch()} className="font-semibold underline">
            Try again
          </button>
        </div>
      ) : addresses.length ? (
        <Skeleton loading={isPending} label="Loading addresses">
          <div className={`mt-6 grid gap-3 ${compact ? "" : "lg:grid-cols-2"}`}>
            {(compact ? addresses.slice(0, 1) : addresses).map((address) => (
              <article
                key={address.id}
                className="rounded-xl border border-emmac-line bg-white p-4 sm:p-5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <MapPin size={18} className="text-emmac-rose" />
                    <h3 className="font-semibold text-emmac-ink">{address.label}</h3>
                  </div>
                  {address.isDefault && (
                    <span className="rounded-full bg-emmac-pale px-2.5 py-1 text-[11px] font-bold text-emmac-rose">
                      Default
                    </span>
                  )}
                </div>
                <p className="mt-3 text-sm font-semibold text-emmac-ink">
                  {address.firstName} {address.lastName}
                </p>
                <p className="mt-1 text-sm leading-relaxed text-emmac-muted">
                  {address.addressLine}
                  <br />
                  {address.town}, {address.county}
                  <br />
                  {address.phone}
                </p>
                {!compact && (
                  <div className="mt-4 flex flex-wrap gap-3 border-t border-emmac-line pt-4 text-sm font-semibold">
                    <button
                      type="button"
                      onClick={() => edit(address)}
                      className="inline-flex items-center gap-1.5 text-emmac-rose hover:text-emmac-berry"
                    >
                      <Pencil size={15} /> Edit
                    </button>
                    {!address.isDefault && (
                      <button
                        type="button"
                        disabled={makeDefault.isPending}
                        onClick={() => makeDefault.mutate(address)}
                        className="inline-flex items-center gap-1.5 text-emmac-rose hover:text-emmac-berry"
                      >
                        <Check size={15} /> Make default
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        setDeleting(address.id);
                        remove.reset();
                      }}
                      className="ml-auto inline-flex items-center gap-1.5 text-red-700"
                    >
                      <Trash2 size={15} /> Remove
                    </button>
                  </div>
                )}
                {deleting === address.id && !compact && (
                  <div className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-800">
                    <p>Remove this address from your account?</p>
                    {remove.isError && (
                      <p role="alert" className="mt-1">
                        {remove.error.message}
                      </p>
                    )}
                    <div className="mt-3 flex gap-3">
                      <button
                        type="button"
                        onClick={() => setDeleting(null)}
                        className="font-semibold underline"
                      >
                        Keep address
                      </button>
                      <button
                        type="button"
                        disabled={remove.isPending}
                        onClick={() => remove.mutate(address.id)}
                        className="font-bold"
                      >
                        {remove.isPending ? "Removing..." : "Yes, remove"}
                      </button>
                    </div>
                  </div>
                )}
              </article>
            ))}
          </div>
        </Skeleton>
      ) : (
        <div className="mt-6 rounded-xl border border-dashed border-emmac-line bg-emmac-pale/50 p-6 text-center">
          <MapPin size={24} className="mx-auto text-emmac-rose" />
          <h3 className="mt-2 font-semibold text-emmac-ink">No addresses saved yet</h3>
          <p className="mt-1 text-sm text-emmac-muted">
            Save your delivery details once for an easier checkout.
          </p>
          {!compact && (
            <button
              type="button"
              onClick={add}
              className="mt-4 text-sm font-semibold text-emmac-rose underline underline-offset-4"
            >
              Add your first address
            </button>
          )}
        </div>
      )}
      {makeDefault.isError && (
        <p role="alert" className="mt-3 text-sm text-red-700">
          {makeDefault.error.message}
        </p>
      )}
      {editing && !compact && (
        <form
          className="mt-6 rounded-xl border border-emmac-line bg-emmac-pale/50 p-4 sm:p-6"
          onSubmit={(event) => {
            event.preventDefault();
            save.mutate();
          }}
        >
          <h3 className="font-emmac-display text-2xl text-emmac-berry">
            {editing === "new" ? "Add an address" : "Edit address"}
          </h3>
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <label className="text-sm font-semibold text-emmac-ink">
              Label
              <input
                className={inputClass}
                required
                maxLength={40}
                placeholder="Home or Work"
                value={draft.label}
                onChange={(event) => setDraft({ ...draft, label: event.target.value })}
              />
            </label>
            <span className="hidden sm:block" />
            <label className="text-sm font-semibold text-emmac-ink">
              First name
              <input
                className={inputClass}
                required
                maxLength={80}
                autoComplete="given-name"
                value={draft.firstName}
                onChange={(event) => setDraft({ ...draft, firstName: event.target.value })}
              />
            </label>
            <label className="text-sm font-semibold text-emmac-ink">
              Last name
              <input
                className={inputClass}
                required
                maxLength={80}
                autoComplete="family-name"
                value={draft.lastName}
                onChange={(event) => setDraft({ ...draft, lastName: event.target.value })}
              />
            </label>
            <label className="text-sm font-semibold text-emmac-ink">
              Kenyan mobile number
              <input
                className={inputClass}
                required
                type="tel"
                inputMode="tel"
                pattern="([+]254|254|0)[17][0-9]{8}"
                title="Use a Kenyan mobile number such as 0712345678"
                placeholder="0712345678"
                value={draft.phone}
                onChange={(event) => setDraft({ ...draft, phone: event.target.value })}
              />
            </label>
            <div className="sm:col-span-2">
              <StreetField
                labelClassName="text-sm font-semibold text-emmac-ink"
                inputClassName={inputClass}
                value={draft.addressLine}
                onChange={(addressLine) => setDraft({ ...draft, addressLine })}
                onPlace={(place) => setDraft({ ...draft, ...place })}
              />
            </div>
            <label className="text-sm font-semibold text-emmac-ink">
              Town or area
              <input
                className={inputClass}
                required
                maxLength={80}
                autoComplete="address-level2"
                value={draft.town}
                onChange={(event) => setDraft({ ...draft, town: event.target.value })}
              />
            </label>
            <CountyField
              labelClassName="text-sm font-semibold text-emmac-ink"
              triggerClassName="mt-1.5 min-h-11 bg-white px-3.5 text-base font-semibold sm:text-sm"
              value={draft.county}
              onChange={(county) => setDraft({ ...draft, county })}
            />
          </div>
          <label className="mt-4 flex items-center gap-2 text-sm text-emmac-ink">
            <input
              type="checkbox"
              checked={draft.isDefault}
              disabled={
                editing !== "new" &&
                addresses.some((address) => address.id === editing && address.isDefault)
              }
              onChange={(event) => setDraft({ ...draft, isDefault: event.target.checked })}
              className="accent-emmac-rose"
            />{" "}
            Use as my default address
          </label>
          {save.isError && (
            <p role="alert" className="mt-4 text-sm text-red-700">
              {save.error.message}
            </p>
          )}
          <div className="mt-5 flex flex-wrap gap-3">
            <button
              type="submit"
              disabled={save.isPending}
              className="rounded-lg bg-emmac-berry px-5 py-2.5 text-sm font-semibold text-white hover:bg-emmac-rose disabled:opacity-50"
            >
              {save.isPending ? "Saving..." : "Save address"}
            </button>
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="rounded-lg border border-emmac-line px-5 py-2.5 text-sm font-semibold text-emmac-ink"
            >
              Cancel
            </button>
          </div>
        </form>
      )}
    </section>
  );
}
