/** The 47 counties of Kenya, in alphabetical order. */
export const counties = [
  "Baringo",
  "Bomet",
  "Bungoma",
  "Busia",
  "Elgeyo-Marakwet",
  "Embu",
  "Garissa",
  "Homa Bay",
  "Isiolo",
  "Kajiado",
  "Kakamega",
  "Kericho",
  "Kiambu",
  "Kilifi",
  "Kirinyaga",
  "Kisii",
  "Kisumu",
  "Kitui",
  "Kwale",
  "Laikipia",
  "Lamu",
  "Machakos",
  "Makueni",
  "Mandera",
  "Marsabit",
  "Meru",
  "Migori",
  "Mombasa",
  "Murang'a",
  "Nairobi",
  "Nakuru",
  "Nandi",
  "Narok",
  "Nyamira",
  "Nyandarua",
  "Nyeri",
  "Samburu",
  "Siaya",
  "Taita-Taveta",
  "Tana River",
  "Tharaka-Nithi",
  "Trans Nzoia",
  "Turkana",
  "Uasin Gishu",
  "Vihiga",
  "Wajir",
  "West Pokot",
];

/** A name without case, accents, spaces, punctuation or "County". */
export const countyKey = (name: string) =>
  name
    .normalize("NFD")
    .toLowerCase()
    .replace(/\s+(county|city)\b/g, "")
    .replace(/[^a-z]/g, "");

/** The county a name refers to, however it is spelled: "Muranga County" is "Murang'a". */
export function matchCounty(name: string) {
  const key = countyKey(name);
  return counties.find((county) => countyKey(county) === key);
}
