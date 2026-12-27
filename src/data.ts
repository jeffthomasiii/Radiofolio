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
  id: string;
  model: string;
  service: string;
  program: string;
  installed: string;
  color: string;
};
export type State = { radios: Radio[]; programs: Program[]; demo: boolean };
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
export function status(r: Radio, s: State) {
  const target = s.programs.find((p) => p.name === r.program);
  return !target || target.reference || !r.installed
    ? "Unconfirmed"
    : target.revision === r.installed
      ? "Current"
      : "Update required";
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
  const used = new Set<string>();
  const records = body.map((row, i) => {
    if (row.length !== keys.length)
      throw Error("Check columns on row " + (i + 2));
    const get = (...names: string[]) =>
      names.map((n) => row[keys.indexOf(n)]?.trim()).find(Boolean) || "";
    const id = get("device_id", "id"),
      slot = get("memory", "location", "slot"),
      label = get("display_name", "name"),
      rx = get("rx_mhz", "frequency");
    const inventory =
      keys.includes("device_id") ||
      (keys.includes("id") && !keys.includes("memory"));
    const group = get("reference_program");
    if (keys.includes("reference_program") && (!group || inventory))
      throw Error("Expected a reference program and memory on row " + (i + 2));
    const key = inventory
      ? id
      : group && slot
        ? JSON.stringify([group, slot])
        : slot;
    if (!key || used.has(key))
      throw Error("Missing or repeated ID or memory on row " + (i + 2));
    used.add(key);
    if (inventory) {
      const quantity = Number(get("quantity") || 1);
      if (!Number.isInteger(quantity) || quantity < 1 || quantity > 100)
        throw Error("Expected quantity of 1 to 100.");
      if (!get("model")) throw Error("Missing model on row " + (i + 2));
      return {
        id,
        quantity,
        model: get("model"),
        details: Object.fromEntries(
          extras.map((k) => [k, get(k.toLowerCase())]),
        ),
        service: get("service") || "Unknown",
        program: get("program"),
        installed: "",
        color: "#899196",
      };
    }
    if (!rx && !label)
      throw Error("Missing name or frequency on row " + (i + 2));
    return {
      slot,
      name: label || rx,
      rx,
      fields: Object.fromEntries(header.map((key, j) => [key, row[j]])),
    };
  });
  if (keys.includes("reference_program")) {
    const groups = new Map<string, Program>();
    (records as Channel[]).forEach((channel, i) => {
      const name = body[i][keys.indexOf("reference_program")].trim();
      if (!groups.has(name))
        groups.set(name, { name, reference: true, channels: [], revision: "" });
      groups.get(name)!.channels.push(channel);
    });
    return { references: Array.from(groups.values()) };
  }
  if (!("id" in records[0])) return { channels: records as Channel[] };
  const radios = (records as (Radio & { quantity: number })[]).flatMap(
    ({ quantity, ...radio }) =>
      Array.from({ length: quantity }, (_, i) => ({
        ...radio,
        id: quantity === 1 ? radio.id : radio.id + " #" + (i + 1),
      })),
  );
  if (new Set(radios.map((r) => r.id)).size !== radios.length)
    throw Error("Duplicate IDs after splitting quantities.");
  return { radios };
}
