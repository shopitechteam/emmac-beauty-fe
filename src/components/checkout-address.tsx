"use client";

import { MapPin, Pencil, Plus, Truck } from "lucide-react";
import { useState } from "react";
import { CountyField, StreetField } from "@/components/address-fields";
import type { SavedAddress } from "@/lib/types";

export type AddressDraft = Omit<SavedAddress, "id">;

export const MAX_ADDRESSES = 10;
const COLLAPSED_COUNT = 3;
const LABELS = ["Home", "Work", "Other"];

/** The customer's saved addresses, to pick one, edit one or start a new one. */
export function SavedAddressPicker({
  addresses,
  selectedId,
  onSelect,
  onEdit,
  onAdd,
}: {
  addresses: SavedAddress[];
  selectedId?: string;
  onSelect: (address: SavedAddress) => void;
  onEdit: (address: SavedAddress) => void;
  onAdd: () => void;
}) {
  const [showAll, setShowAll] = useState(false);
  const sorted = [...addresses].sort((a, b) => Number(b.isDefault) - Number(a.isDefault));
  const shown = showAll
    ? sorted
    : sorted.filter((item, index) => index < COLLAPSED_COUNT || item.id === selectedId);

  return (
    <section className="flow-panel">
      <h2>
        <MapPin size={22} /> Delivery address
      </h2>
      <div className="flow-option-list" role="radiogroup" aria-label="Saved addresses">
        {shown.map((item) => (
          <div key={item.id} className="relative">
            <label className="flow-option pr-14!">
              <input
                type="radio"
                name="address"
                checked={item.id === selectedId}
                onChange={() => onSelect(item)}
              />
              <span className="min-w-0 wrap-anywhere">
                <strong className="flex flex-wrap items-center gap-x-2 gap-y-1">
                  {item.firstName} {item.lastName}
                  <span className="rounded-full border border-emmac-line bg-emmac-paper px-2 py-0.5 text-[11px] font-semibold text-emmac-muted">
                    {item.label}
                  </span>
                  {item.isDefault && (
                    <span className="rounded-full bg-emmac-rose px-2 py-0.5 text-[11px] font-semibold text-white">
                      Default
                    </span>
                  )}
                </strong>
                <small>{item.phone}</small>
                <small>
                  {item.addressLine}, {item.town}, {item.county}
                </small>
              </span>
            </label>
            <button
              type="button"
              onClick={() => onEdit(item)}
              aria-label={`Edit ${item.label} address, ${item.addressLine}`}
              className="absolute top-1 right-1 grid size-11 place-items-center rounded-lg text-emmac-rose hover:text-emmac-berry"
            >
              <Pencil size={17} aria-hidden="true" />
            </button>
          </div>
        ))}
      </div>
      {shown.length < sorted.length && (
        <button
          type="button"
          onClick={() => setShowAll(true)}
          className="min-h-11 text-sm font-semibold text-emmac-rose underline underline-offset-4"
        >
          Show all {sorted.length} addresses
        </button>
      )}
      <button
        type="button"
        onClick={onAdd}
        className="flex min-h-12 items-center justify-center gap-2 rounded-[9px] border border-dashed border-emmac-rose text-sm font-semibold text-emmac-rose hover:bg-emmac-pale"
      >
        <Plus size={17} aria-hidden="true" /> Add a new address
      </button>
    </section>
  );
}

/** The fields for a new address, or for one being edited. */
export function AddressForm({
  title,
  note,
  draft,
  onChange,
  onCancel,
  canChooseDefault,
}: {
  title: string;
  note: string;
  draft: AddressDraft;
  onChange: (draft: AddressDraft) => void;
  /** Set when there are saved addresses to go back to. */
  onCancel?: () => void;
  canChooseDefault: boolean;
}) {
  const set = (patch: Partial<AddressDraft>) => onChange({ ...draft, ...patch });
  // An edited address may already carry its own label, such as its town.
  const labels = LABELS.includes(draft.label) ? LABELS : [draft.label, ...LABELS];

  return (
    <section className="flow-panel">
      <div className="flow-review-heading">
        <h2>
          <Truck size={22} /> {title}
        </h2>
        {onCancel && (
          <button type="button" onClick={onCancel}>
            Cancel
          </button>
        )}
      </div>
      <p>{note}</p>
      <div className="two-fields">
        <label>
          First name
          <input
            required
            maxLength={80}
            autoComplete="given-name"
            placeholder="e.g. Amina"
            value={draft.firstName}
            onChange={(event) => set({ firstName: event.target.value })}
          />
        </label>
        <label>
          Last name
          <input
            required
            maxLength={80}
            autoComplete="family-name"
            placeholder="e.g. Kariuki"
            value={draft.lastName}
            onChange={(event) => set({ lastName: event.target.value })}
          />
        </label>
      </div>
      <label>
        Phone number
        <input
          required
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          pattern="([+]254|254|0)[17][0-9]{8}"
          title="Enter a Kenyan mobile number such as 0712345678"
          placeholder="0712345678"
          value={draft.phone}
          onChange={(event) => set({ phone: event.target.value })}
        />
      </label>
      <StreetField
        value={draft.addressLine}
        onChange={(addressLine) => set({ addressLine })}
        onPlace={set}
      />
      <div className="two-fields">
        <label>
          Town or area
          <input
            required
            maxLength={80}
            autoComplete="address-level2"
            value={draft.town}
            onChange={(event) => set({ town: event.target.value })}
          />
        </label>
        <CountyField
          value={draft.county}
          onChange={(county) => set({ county })}
          className="flex flex-col gap-2"
          triggerClassName="h-[50px] text-base"
        />
      </div>
      <div role="group" aria-label="Save address as" className="flex flex-wrap items-center gap-2">
        <span className="mr-1 text-sm font-bold">Save as</span>
        {labels.map((label) => (
          <button
            key={label}
            type="button"
            aria-pressed={draft.label === label}
            onClick={() => set({ label })}
            className={`min-h-11 rounded-full border px-4 text-sm font-semibold ${draft.label === label ? "border-emmac-rose bg-emmac-pale text-emmac-berry" : "border-emmac-line text-emmac-muted"}`}
          >
            {label}
          </button>
        ))}
      </div>
      {canChooseDefault && (
        <label className="min-h-11 flex-row! items-center gap-2.5! font-normal!">
          <input
            type="checkbox"
            className="size-5! accent-emmac-rose"
            checked={draft.isDefault}
            onChange={(event) => set({ isDefault: event.target.checked })}
          />
          Use as my default address
        </label>
      )}
    </section>
  );
}
