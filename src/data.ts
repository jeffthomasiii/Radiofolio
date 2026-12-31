import Papa from "papaparse";
import read from "read-excel-file";
export type Channel = {
  slot: string;
  name: string;
  rx: string;
  fields: Record<string, string>;
};
export type Program = {
  name: string;
  channels: Channel[];
  revision: string;
  reference?: boolean;
  description?: string;
};
export const extras = [
  "Owner",
  "Serial_Number",
  "Firmware",
  "Software",
  "Last_Programmed",
  "Programming_Evidence",
  "Antenna",
  "Battery",
  "Known_Good_Backup",
  "Notes",
] as const;
export type Radio = {
  details?: Partial<Record<(typeof extras)[number], string>>;
  photo?: string;
  imageId?: string;
  personalId?: string;
  gearIds?: string[];
  usePersonal?: boolean;
  reviewed?: boolean;
  factory?: boolean;
  id: string;
  model: string;
  service: string;
  program: string;
  installed: string;
  color: string;
};
export type ModelImage = { id: string; name: string; src: string };
export const categories = [
  "Antenna",
  "Power supply",
  "Meter / test equipment",
  "Headset / audio",
  "Battery",
  "Cable / adapter",
  "Charger",
  "Portable power station",
  "Programming cable",
  "RF cable / adapter",
  "Power cable / connector",
  "Mount / support",
  "Case / enclosure",
  "Solar equipment",
  "Other",
];
export const owners = [
  "Owned",
  "Shared",
  "Ordered",
  "Borrowed",
  "Loaned out",
  "Planned",
  "Sold",
  "Disposed",
  "Unknown",
];
export const conditions = [
  "Unknown",
  "New",
  "Good",
  "Fair",
  "Needs repair",
  "Broken",
  "Retired",
];
export const quantityPattern = /^[1-9][0-9]{0,8}(?:\+| (?:inferred|sets?))?$/i;
export type Equipment = {
  code?: string;
  quantity?: string;
  ownership?: string;
  condition?: string;
  location?: string;
  sourceStatus?: string;
  evidence?: string;
  id: string;
  name: string;
  category: string;
  notes: string;
  photo?: string;
};
export type State = {
  gear?: Equipment[];
  library?: ModelImage[];
  radios: Radio[];
  programs: Program[];
  demo: boolean;
};
export const empty: State = { radios: [], programs: [], demo: false };
const programs = ["Field", "Crew", "Road", "Local FM", "Digital"].map(
  (name, i) => ({
    name,
    revision: "demo",
    channels: ["Summit", "Base", "Trailhead", "Ridge", "Valley"]
      .slice(0, 5 - i)
      .map((name, j) => ({ slot: "00" + (j + 1), name, rx: "", fields: {} })),
  }),
);
export const demo: State = {
  demo: true,
  programs,
  radios: [
    "Ash 01",
    "Gold 02",
    "Pearl 03",
    "Truck 04",
    "Slate 05",
    "Graphite 06",
  ].map((id, i) => ({
    id,
    model: [
      "UV-5G Mini",
      "UV-5G Mini",
      "UV-5G Mini",
      "GMRS-50V2",
      "UV-5R",
      "MD-UV390",
    ][i],
    service: i < 4 ? "GMRS" : "Amateur",
    program: programs[[0, 1, 1, 2, 3, 4][i]].name,
    installed: ["demo", "demo", "old", "demo", "", "demo"][i],
    color: ["#8a9394", "#ffb522", "#edece5", "", "#555d60", "#363b3e"][i],
  })),
};
export const standard = [
  "Master",
  "Family",
  "Mobile",
  "Ham Analog",
  "Ham Digital",
];
export function alias(n: string) {
  switch (n.trim().toUpperCase()) {
    case "UV5R":
    case "UV-5R":
      return "Ham Analog";
    case "TYT":
      return "Ham Digital";
    default:
      return (
        standard.find((x) => x.toLowerCase() === n.trim().toLowerCase()) ||
        n.trim()
      );
  }
}
export function normalize(s: State) {
  // Promote legacy and newly saved device photos once without duplicating image bytes.
  const library = [...(s.library || [])];
  const radios = s.radios.map((r) => {
    if (!r.photo) return r;
    let entry = library.find((i) => i.src === r.photo);
    if (!entry) {
      const label = r.model.trim() || r.id;
      let name = label,
        n = 1;
      while (library.some((i) => i.name.toLowerCase() === name.toLowerCase()))
        name = label + " · " + ++n;
      entry = { id: crypto.randomUUID(), name, src: r.photo };
      library.push(entry);
    }
    return { ...r, personalId: entry.id, photo: undefined };
  });
  const names = new Set(s.programs.map((p) => p.name));
  const map = (n: string) =>
    names.has(n) && names.has(alias(n)) ? n : alias(n);
  return {
    ...s,
    library,
    radios: radios.map((r) => ({ ...r, program: map(r.program) })),
    programs: s.programs.map((p) => ({ ...p, name: map(p.name) })),
  };
}
export function version(name: string, s: State) {
  return s.programs.find((p) => p.name === name)?.revision || "manual";
}
export const factoryLabel = "Factory settings";
export function assignment(r: Radio) {
  return r.factory ? factoryLabel : r.program;
}
export function status(r: Radio, s: State) {
  if (r.factory) return factoryLabel;
  if (!r.program) return "Unassigned";
  if (!r.installed) return "Needs check";
  return r.installed === version(r.program, s) ? "Current" : "Update required";
}
export async function parse(file: File) {
  if (file.size > 3000000) throw Error("Select a file under 3 MB.");
  let rows: string[][];
  if (/\.xlsx$/i.test(file.name))
    rows = (await read(file)).map((row) =>
      row.map((v) =>
        v instanceof Date ? v.toISOString().slice(0, 10) : String(v ?? ""),
      ),
    );
  else {
    const result = Papa.parse<string[]>(await file.text(), {
      skipEmptyLines: "greedy",
    });
    if (result.errors.length) throw Error(result.errors[0].message);
    rows = result.data;
  }
  const [header, ...body] = rows;
  if (!body.length || body.length > 5000)
    throw Error("Expected 1 to 5,000 data rows with a header.");
  const keys = header.map((x) => x.trim().toLowerCase());
  if (new Set(keys).size !== keys.length || keys.includes(""))
    throw Error("Check for blank or duplicate headers.");
  return { keys, header, body };
}
