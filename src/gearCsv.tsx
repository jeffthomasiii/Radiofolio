import Papa from "papaparse";
import { useState } from "react";
import {
  type State,
  type Equipment,
  categories,
  parse,
  owners,
  conditions,
  quantityPattern,
} from "./data";
import { saveFile } from "./device";

const fields = [
  "Gear_ID",
  "Item_name",
  "Category",
  "Quantity",
  "Ownership",
  "Condition",
  "Storage_location",
  "Notes",
  "Linked_radios",
  "Status",
  "Evidence",
];
export const code = (g: Equipment) => g.code || g.id;
export const key = (v: string) => v.trim().toLowerCase();
export function downloadGear(state?: State) {
  const data = state
    ? (state.gear || []).map((g) => [
        code(g),
        g.name,
        g.category,
        g.quantity || "1",
        g.ownership || "Unknown",
        g.condition || "Unknown",
        g.location || "",
        g.notes,
        JSON.stringify(
          state.radios
            .filter((r) => r.gearIds?.includes(g.id))
            .map((r) => r.id),
        ),
        g.sourceStatus || "",
        g.evidence || "",
      ])
    : [
        [
          "EXAMPLE-01",
          "Sample antenna",
          "Antenna",
          "1",
          "Owned",
          "Good",
          "Office",
          "Replace this example",
          "",
          "",
          "",
        ],
      ];
  void saveFile(
    new Blob(
      ["\uFEFF", Papa.unparse({ fields, data }, { escapeFormulae: true })],
      { type: "text/csv;charset=utf-8" },
    ),
    state ? "Radiofolio_Gear.csv" : "Radiofolio_Gear_Template.csv",
  );
}
export function GearTools({
  choose,
  state,
}: {
  choose: () => void;
  state?: State;
}) {
  return (
    <div className="gearTools">
      <button className="download" onClick={choose}>
        Import gear
      </button>
      {state && (
        <button
          className="download"
          disabled={!state.gear?.length}
          onClick={() => downloadGear(state)}
        >
          Export gear CSV
        </button>
      )}
      <button onClick={() => downloadGear()}>Gear template</button>
    </div>
  );
}
type FileRows = Awaited<ReturnType<typeof parse>>;
const legacy: Record<string, [string, string]> = {
  "radio gear": ["Owned", "Unknown"],
  shared: ["Shared", "Unknown"],
  "ordered only": ["Ordered", "Unknown"],
  "broken history": ["Unknown", "Broken"],
  "condition unknown": ["Owned", "Unknown"],
};
function plan(state: State, file: FileRows) {
  const columns = file.keys.map((k) => k.replace(/[ _-]/g, ""));
  if (new Set(columns).size !== columns.length)
    throw Error("Duplicate gear column. Check spacing in the headers.");
  if (!columns.includes("gearid") || !columns.includes("itemname"))
    throw Error("Use the Gear template with Gear_ID and Item_name.");
  const gear = new Map((state.gear || []).map((g) => [key(code(g)), g]));
  const seen = new Set<string>(),
    changes: string[] = [],
    missing = new Set<string>();
  const linked = new Map(
    state.radios.map((r) => [key(r.id), new Set(r.gearIds || [])]),
  );
  let added = 0,
    links = 0;
  for (const [index, row] of file.body.entries()) {
    const fail = (message: string): never => {
      throw Error("Row " + (index + 2) + " · " + message);
    };
    if (row.length > columns.length)
      fail("More values than headers. Check commas and quotes.");
    const read = (...names: string[]) => {
      for (const n of names) {
        const value = row[columns.indexOf(n)]?.trim();
        if (value) return value.replace(/^'(?=[=+@-])/, "");
      }
      return "";
    };
    const id = read("gearid"),
      name = read("itemname"),
      k = key(id);
    if (!id || !name) fail("Gear_ID and Item_name are required.");
    if (seen.has(k)) fail("Duplicate Gear_ID " + id);
    seen.add(k);
    const old = gear.get(k);
    const choice = (v: string, options: string[], label: string) =>
      options.find((o) => key(o) === key(v)) ||
      fail(
        "Unknown " + label + " “" + v + "”. Choose " + options.join(", ") + ".",
      );
    const status = read("status");
    const mapped = Object.hasOwn(legacy, key(status))
      ? legacy[key(status)]
      : undefined;
    const ownership = choice(
      read("ownership", "ownershipstatus") ||
        (!mapped && status ? status : "") ||
        old?.ownership ||
        mapped?.[0] ||
        "Unknown",
      owners,
      "ownership",
    );
    const condition = choice(
      read("condition", "equipmentcondition") ||
        old?.condition ||
        mapped?.[1] ||
        "Unknown",
      conditions,
      "condition",
    );
    const category = choice(
      read("category") || old?.category || "Other",
      categories,
      "category",
    );
    const quantity = read("quantity", "qty") || old?.quantity || "1";
    if (!quantityPattern.test(quantity))
      fail(
        "Quantity must be a positive whole number, optionally with +, inferred, set or sets.",
      );
    const entry: Equipment = {
      ...old,
      id: old?.id || crypto.randomUUID(),
      code: id,
      name,
      category,
      quantity,
      ownership,
      condition,
      location: read("storagelocation", "location") || old?.location || "",
      notes: read("notes") || old?.notes || "",
      sourceStatus: status || old?.sourceStatus || "",
      evidence: read("evidence", "evidence2026") || old?.evidence || "",
    };
    if (!old) added++;
    gear.set(k, entry);
    changes.push(
      (old ? "Update " : "Add ") +
        id +
        " · " +
        name +
        " · " +
        quantity +
        " · " +
        ownership +
        " · " +
        condition,
    );
    const raw = read("linkedradios", "radioids", "deviceid");
    if (raw) {
      let ids: unknown;
      try {
        ids = raw.startsWith("[") ? JSON.parse(raw) : raw.split(";");
      } catch {
        fail("Check Linked_radios. Separate IDs with semicolons.");
      }
      if (
        !Array.isArray(ids) ||
        !ids.every((x) => typeof x === "string" && x.trim())
      )
        throw Error("Row " + (index + 2) + " · Invalid linked radio IDs.");
      for (const radio of ids) {
        const set = linked.get(key(radio));
        if (!set || state.demo) {
          missing.add(radio);
          continue;
        }
        if (!set.has(entry.id)) {
          set.add(entry.id);
          links++;
        }
      }
    }
  }
  const radios = state.radios.map((r) => ({
    ...r,
    gearIds: [...linked.get(key(r.id))!],
  }));
  return {
    next: { ...state, gear: [...gear.values()], radios },
    added,
    updated: changes.length - added,
    changes,
    links,
    missing: [...missing],
  };
}
export function GearReview({
  state,
  file,
  close,
  save,
}: {
  state: State;
  file: FileRows;
  close: () => void;
  save: (s: State) => Promise<void>;
}) {
  const [busy, wait] = useState(false);
  const [result] = useState(() => {
    try {
      return plan(state, file);
    } catch (e) {
      return e instanceof Error ? e : new Error("Check the gear file.");
    }
  });
  if (result instanceof Error)
    return (
      <>
        <h2>Check gear file</h2>
        <p role="alert">{result.message}</p>
        <p>No changes saved.</p>
      </>
    );
  const { next, added, updated, changes, links, missing } = result;
  return (
    <>
      <h2>Review gear import</h2>
      <b>
        {added} new · {updated} matching · {links} new{" "}
        {links === 1 ? "link" : "links"}
      </b>
      <p>
        Matching gear IDs update supplied fields. Blank fields keep existing
        values. Photos and existing links stay in place. Different IDs create
        separate records even when names match.
      </p>
      {missing.length > 0 && (
        <p role="alert">
          Unmatched radio IDs will be skipped. Import your radios first to link{" "}
          {missing.join(", ")}.
        </p>
      )}
      <details>
        <summary>Review {changes.length} records</summary>
        {changes.map((line, i) => (
          <p key={i}>{line}</p>
        ))}
      </details>
      <footer className="gearTools">
        <button onClick={close} disabled={busy}>
          Cancel
        </button>
        <button
          className="primary"
          disabled={busy}
          onClick={() => {
            wait(true);
            void save(next);
          }}
        >
          Confirm import
        </button>
      </footer>
    </>
  );
}
