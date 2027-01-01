"use client";

import { Check, ChevronDown, MapPin } from "lucide-react";
import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import {
  Command,
  CommandEmpty,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { counties, countyKey, matchCounty } from "@/lib/counties";
import type { PlaceAddress, PlaceSuggestion } from "@/lib/places";
import { cn } from "@/lib/utils";

const MIN_SEARCH = 3;

async function askPlaces<T>(body: object, signal?: AbortSignal): Promise<T> {
  const response = await fetch("/api/places", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    signal,
  });
  if (!response.ok) throw new Error(`Address search answered ${response.status}`);
  return response.json() as Promise<T>;
}

/**
 * The street field, with Google Maps suggestions in Kenya. Choosing one reports
 * the whole address. Without suggestions it is an ordinary text field.
 */
export function StreetField({
  value,
  onChange,
  onPlace,
  labelClassName,
  inputClassName,
}: {
  value: string;
  onChange: (value: string) => void;
  onPlace: (address: PlaceAddress) => void;
  labelClassName?: string;
  inputClassName?: string;
}) {
  const id = useId();
  const box = useRef<HTMLDivElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const searching = useRef<AbortController | null>(null);
  const choosing = useRef<AbortController | null>(null);
  const session = useRef("");
  const [suggestions, setSuggestions] = useState<PlaceSuggestion[]>([]);
  const [active, setActive] = useState(-1);
  const [note, setNote] = useState("");
  const open = suggestions.length > 0;

  // The address arrives after a moment, when the form may have changed.
  const report = useRef(onPlace);
  useEffect(() => {
    report.current = onPlace;
  });

  function stopSearch() {
    if (timer.current) clearTimeout(timer.current);
    searching.current?.abort();
  }
  useEffect(
    () => () => {
      stopSearch();
      choosing.current?.abort();
    },
    [],
  );

  // Keep the list clear of the phone keyboard and the bar at the bottom.
  useEffect(() => {
    const field = box.current;
    if (!open || !field) return;
    const list = field.querySelector("[data-suggestions]")!.getBoundingClientRect();
    const visible = (window.visualViewport?.height ?? window.innerHeight) - 80;
    if (list.bottom > visible) field.scrollIntoView({ block: "start" });
  }, [open]);

  function close() {
    stopSearch();
    setSuggestions([]);
    setActive(-1);
  }

  function search(text: string) {
    onChange(text);
    setNote("");
    stopSearch();
    choosing.current?.abort();
    if (text.trim().length < MIN_SEARCH) return close();
    timer.current = setTimeout(async () => {
      const controller = new AbortController();
      searching.current = controller;
      session.current ||= crypto.randomUUID();
      try {
        const found = await askPlaces<{ suggestions: PlaceSuggestion[] }>(
          { input: text, session: session.current },
          controller.signal,
        );
        if (controller.signal.aborted) return;
        setSuggestions(found.suggestions);
        setActive(-1);
      } catch {
        // The customer can always type the address.
        if (!controller.signal.aborted) close();
      }
    }, 300);
  }

  async function choose({ id: placeId, name }: PlaceSuggestion) {
    const searchSession = session.current;
    close();
    // Google counts a search as finished once a place is chosen.
    session.current = "";
    onChange(name);
    const controller = new AbortController();
    choosing.current = controller;
    try {
      const address = await askPlaces<PlaceAddress>(
        { placeId, name, session: searchSession },
        controller.signal,
      );
      if (controller.signal.aborted) return;
      report.current(address);
      if (!address.county) {
        setNote("Please choose your county below.");
      } else if (address.addressLine === address.town) {
        setNote("Add your street or a landmark too, so the rider can find you.");
      } else setNote("Town and county filled in. Please check them.");
    } catch {
      if (controller.signal.aborted) return;
      report.current({ addressLine: name, town: name.slice(0, 80), county: "" });
      setNote("Please choose your county below.");
    }
  }

  function onKeyDown(event: KeyboardEvent) {
    if (!open) return;
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      const step = event.key === "ArrowDown" ? 1 : -1;
      const count = suggestions.length;
      setActive((current) =>
        current < 0 && step < 0 ? count - 1 : (current + step + count) % count,
      );
    } else if (event.key === "Enter") {
      event.preventDefault();
      void choose(suggestions[Math.max(active, 0)]);
    } else if (event.key === "Escape") close();
  }

  return (
    <div ref={box} className="relative">
      <label className={labelClassName}>
        Street address or estate
        <input
          required
          maxLength={180}
          autoComplete="off"
          role="combobox"
          aria-autocomplete="list"
          aria-expanded={open}
          aria-controls={`${id}-list`}
          aria-activedescendant={active >= 0 ? `${id}-${active}` : undefined}
          aria-describedby={`${id}-note`}
          placeholder="Search street or building"
          className={inputClassName}
          value={value}
          onChange={(event) => search(event.target.value)}
          onKeyDown={onKeyDown}
          onBlur={close}
        />
      </label>
      {open && (
        <div
          data-suggestions
          className="absolute inset-x-0 top-full z-30 mt-1.5 overflow-hidden rounded-xl border border-emmac-line bg-emmac-paper shadow-xl"
        >
          <ul id={`${id}-list`} role="listbox" aria-label="Suggested addresses">
            {suggestions.map((item, index) => (
              <li
                key={item.id}
                id={`${id}-${index}`}
                role="option"
                aria-selected={index === active}
                // Keeps the focus, and so the list, until the tap is finished.
                onPointerDown={(event) => event.preventDefault()}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => void choose(item)}
                className={`flex min-h-13 cursor-pointer items-center gap-3 px-3.5 py-2 hover:bg-emmac-pale ${index === active ? "bg-emmac-pale" : ""}`}
              >
                <MapPin size={18} className="shrink-0 text-emmac-rose" aria-hidden="true" />
                <span className="min-w-0">
                  <span className="block truncate text-sm font-semibold text-emmac-ink">
                    {item.name}
                  </span>
                  {item.area && (
                    <span className="block truncate text-xs text-emmac-muted">{item.area}</span>
                  )}
                </span>
              </li>
            ))}
          </ul>
          {/* Google requires its name beside suggestions shown without a map. */}
          <p
            translate="no"
            className="m-0 border-t border-emmac-line px-3.5 py-2 text-right text-xs text-[#5e5e5e]"
          >
            Google Maps
          </p>
        </div>
      )}
      <p
        id={`${id}-note`}
        role="status"
        className={note ? "mt-2 mb-0 text-[13px] font-normal text-emmac-muted" : "sr-only"}
      >
        {note}
      </p>
    </div>
  );
}

/** Counties starting with the search come first, then those containing it. */
function countyMatch(county: string, search: string) {
  const position = countyKey(county).indexOf(countyKey(search));
  return position === 0 ? 1 : position > 0 ? 0.5 : 0;
}

/** One of the 47 counties, from a searchable list. */
export function CountyField({
  value,
  onChange,
  className,
  labelClassName,
  triggerClassName,
}: {
  value: string;
  onChange: (county: string) => void;
  className?: string;
  labelClassName?: string;
  triggerClassName?: string;
}) {
  const id = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const [missing, setMissing] = useState(false);
  const selected = matchCounty(value);
  const invalid = missing && !selected;

  return (
    <div className={className}>
      <label htmlFor={id} className={labelClassName}>
        County
      </label>
      <div className="relative">
        {/* Takes part in the form's own checks and in the browser's autofill. */}
        <input
          required
          tabIndex={-1}
          aria-hidden="true"
          autoComplete="address-level1"
          className="pointer-events-none absolute inset-0 size-full opacity-0"
          value={selected ?? ""}
          onChange={(event) => {
            const county = matchCounty(event.target.value);
            if (county) onChange(county);
          }}
          onInvalid={(event) => {
            event.preventDefault();
            setMissing(true);
            const field = event.currentTarget;
            if (field.form?.querySelector("input:invalid") !== field) return;
            trigger.current?.focus({ preventScroll: true });
            // Centred, so the message below is clear of the bar at the bottom.
            trigger.current?.scrollIntoView({ block: "center" });
          }}
        />
        <Popover open={open} onOpenChange={setOpen}>
          <PopoverTrigger asChild>
            <button
              ref={trigger}
              id={id}
              type="button"
              role="combobox"
              aria-expanded={open}
              aria-haspopup="dialog"
              aria-controls={`${id}-popup`}
              aria-invalid={invalid}
              aria-describedby={invalid ? `${id}-error` : undefined}
              className={cn(
                "relative flex w-full items-center justify-between gap-2 rounded-lg border border-emmac-line bg-emmac-paper px-3 text-left font-normal text-emmac-ink outline-none focus-visible:border-emmac-rose focus-visible:ring-2 focus-visible:ring-emmac-rose/20 data-[state=open]:border-emmac-rose",
                triggerClassName,
                invalid && "border-emmac-rose",
              )}
            >
              <span className={cn("truncate", !selected && "text-emmac-muted")}>
                {selected ?? "Choose a county"}
              </span>
              <ChevronDown
                size={17}
                aria-hidden="true"
                className={cn(
                  "shrink-0 text-emmac-muted transition-transform motion-reduce:transition-none",
                  open && "rotate-180",
                )}
              />
            </button>
          </PopoverTrigger>
          <PopoverContent
            id={`${id}-popup`}
            collisionPadding={12}
            aria-label="Choose a county"
            className="flex h-90 max-h-(--radix-popover-content-available-height) w-(--radix-popover-trigger-width) min-w-60"
            onOpenAutoFocus={(event) => {
              const popup = event.currentTarget as HTMLElement;
              const list = popup.querySelector<HTMLElement>("[cmdk-list]");
              const chosen = popup.querySelector<HTMLElement>("[data-chosen]");
              if (list && chosen)
                list.scrollTop +=
                  chosen.getBoundingClientRect().top -
                  list.getBoundingClientRect().top -
                  (list.clientHeight - chosen.clientHeight) / 2;
              // On a phone the keyboard would cover the list, so it waits for a tap.
              if (!window.matchMedia("(pointer: coarse)").matches) return;
              event.preventDefault();
              popup.focus();
            }}
          >
            <Command label="Counties" filter={countyMatch} defaultValue={selected}>
              <CommandInput placeholder="Search county" />
              <CommandList>
                <CommandEmpty>No county found.</CommandEmpty>
                {counties.map((county) => (
                  <CommandItem
                    key={county}
                    value={county}
                    data-chosen={county === selected || undefined}
                    onSelect={() => {
                      onChange(county);
                      setOpen(false);
                    }}
                    className={county === selected ? "font-semibold text-emmac-berry" : undefined}
                  >
                    {county}
                    {county === selected && (
                      <Check size={16} className="text-emmac-rose" aria-label="Selected" />
                    )}
                  </CommandItem>
                ))}
              </CommandList>
            </Command>
          </PopoverContent>
        </Popover>
      </div>
      {invalid && (
        <p id={`${id}-error`} role="alert" className="mt-1.5 mb-0 text-[13px] text-emmac-rose">
          Choose your county.
        </p>
      )}
    </div>
  );
}
