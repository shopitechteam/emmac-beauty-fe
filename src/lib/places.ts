import { matchCounty } from "@/lib/counties";

export type PlaceSuggestion = { id: string; name: string; area: string };
/** What a chosen place fills in. An unknown town repeats the place; an unknown county is empty. */
export type PlaceAddress = { addressLine: string; town: string; county: string };

export type GooglePlace = {
  addressComponents?: Array<{ longText?: string; types?: string[] }>;
};

export function placeAddress(name: string, place: GooglePlace): PlaceAddress {
  const components = place.addressComponents ?? [];
  const part = (type: string) =>
    components.find((component) => component.types?.includes(type))?.longText ?? "";
  // Google still files some places under the old provinces, such as "Coast" for
  // Mombasa. Their town then names the county.
  const county =
    [part("administrative_area_level_1"), part("administrative_area_level_2"), part("locality")]
      .map(matchCounty)
      .find(Boolean) ?? "";
  const town =
    part("locality") || part("sublocality_level_1") || part("administrative_area_level_4") || name;
  const route = part("route");
  const addressLine =
    route && !name.toLowerCase().includes(route.toLowerCase()) ? `${name}, ${route}` : name;
  return { addressLine: addressLine.slice(0, 180), town: town.slice(0, 80), county };
}
