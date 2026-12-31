import { GearTools } from "./gearCsv";
import { saveFile } from "./device";
import { assignment, factoryLabel } from "./data";
import { useState } from "react";
import Papa from "papaparse";
import { parse, State, Program, Radio, extras, alias, empty } from "./data";
export const kinds = ["Inventory", "Radios", "Programs", "Channels"] as const;
type Kind = (typeof kinds)[number];
const samples = {
  Radios: {
    Device_ID: "Unit-01",
    Model: "Handheld",
    Service: "GMRS",
    Program: "Field",
    ...Object.fromEntries(extras.map((k) => [k, ""])),
  },
  Programs: { Program: "Field", Description: "Field team", Device_ID: "" },
  Channels: {
    Program: "Field",
    Memory: "031",
    Display_Name: "Example",
    RX_MHz: "",
    Mode: "",
    Notes: "",
  },
};
function template(k: Kind) {
  const rows =
    k === "Inventory"
      ? Object.entries(samples).map(([key, x]) => ({
          Record_Type: key.slice(0, -1),
          ...x,
        }))
      : [samples[k]];
  const fields = [...new Set(rows.flatMap((r) => Object.keys(r)))];
  const data = rows.map((r) => fields.map((f) => Reflect.get(r, f) ?? ""));
  void saveFile(
    new Blob(["\uFEFF", Papa.unparse({ fields, data })], {
      type: "text/csv;charset=utf-8",
    }),
    "Radiofolio_" + k + "_Template.csv",
  );
}
export function Imports({
  choose,
  chooseGear,
}: {
  chooseGear: () => void;
  choose: (k: Kind) => void;
}) {
  return (
    <div className="panel">
      <h2>Import files</h2>
      <p>
        CSV, Excel (.xlsx, first sheet) or delimited TXT · 3 MB, up to 5,000
        rows. Keep headers and replace the examples. Format IDs and memory
        numbers as text.
      </p>
      <div className="importLine">
        <b>Gear</b>
        <small>
          Gear_ID and Item_name required. Matching IDs keep photos and links.
        </small>
        <GearTools choose={chooseGear} />
      </div>
      {kinds.map((k, i) => (
        <div key={k} className="importLine">
          <b>{k}</b>
          <small>
            {
              [
                "Automatically detects radios, programs or channels. For mixed files, use Radio, Program or Channel in Record_Type.",
                "Device_ID and Model required. Use Factory settings in Program for stock radios. Matching IDs keep photos.",
                "Program names and descriptions. Optionally assign one existing Device_ID per row.",
                "One list per program. Include Program or select a destination for a CHIRP file. Replaces each included list.",
              ][i]
            }
          </small>
          <div className="actions">
            <button className="primary" onClick={() => choose(k)}>
              Import {k.toLowerCase()}
            </button>
            <button className="download" onClick={() => template(k)}>
              {k} template
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}
// Infer only a single unambiguous file layout. Explicit types always win.
function detectKind(keys: string[]): Kind | undefined {
  if (keys.includes("record_type")) return "Inventory";
  const has = (...names: string[]) => names.some((n) => keys.includes(n));
  const model = has("model"),
    slot = has("location", "memory", "slot");
  if (model && slot) return;
  if (model && has("device_id", "id")) return "Radios";
  if (slot && has("display_name", "name", "rx_mhz", "frequency"))
    return "Channels";
  if (!model && !slot && has("program") && !has("reference_program"))
    return "Programs";
}
export function prepare(
  file: Awaited<ReturnType<typeof parse>>,
  kind: Kind,
  state: State,
  destination: string,
) {
  const { keys, header, body } = file;
  const base = state.demo ? empty : state;
  const radios = new Map(base.radios.map((r) => [r.id.toLowerCase(), r]));
  const programs = new Map(base.programs.map((p) => [p.name, p]));
  const seen = new Set<string>(),
    assigned = new Map<string, string>(),
    lists = new Map<string, Map<string, Program["channels"][number]>>();
  const log: string[] = [];
  const reference = keys.includes("reference_program");
  const named = (v: string) => (programs.has(v) ? v : alias(v));
  const add = (name: string) => {
    if (!programs.has(name))
      programs.set(name, { name, revision: "", channels: [] });
  };
  let needsTarget = false;
  for (const [i, row] of body.entries()) {
    const fail = (s: string) => {
      throw Error("Row " + (i + 2) + " · " + s);
    };
    if (row.length !== keys.length) fail("Check column count.");
    const field = (...names: string[]) =>
      names.map((n) => row[keys.indexOf(n)]?.trim()).find(Boolean) || "";
    const type =
      field("record_type").toLowerCase() ||
      (kind === "Inventory" ? "" : kind.toLowerCase().slice(0, -1));
    if (
      !["radio", "program", "channel"].includes(type) ||
      (kind !== "Inventory" && type + "s" !== kind.toLowerCase())
    )
      fail(
        kind === "Inventory"
          ? "Record_Type must be Radio, Program or Channel. Check for a blank or misspelled value."
          : "This row does not match " +
              kind +
              ". Use Import inventory for mixed files.",
      );
    const id = field("device_id", "id"),
      model = field("model"),
      rawName = field("reference_program", "program"),
      name =
        type !== "channel" &&
        /^(factory|factory settings)$/i.test(rawName) &&
        !programs.has(rawName)
          ? factoryLabel
          : named(rawName);
    if (type === "radio") {
      const qty = Number(field("quantity") || 1);
      if (!id || !model || !Number.isInteger(qty) || qty < 1 || qty > 100)
        fail("Check Device_ID, Model and quantity.");
      for (let j = 1; j <= qty; j++) {
        const unit = qty > 1 ? id + " #" + j : id,
          key = unit.toLowerCase();
        if (seen.has(key)) fail("Repeated device ID.");
        seen.add(key);
        const old = radios.get(key);
        const details = { ...old?.details };
        for (const k of extras) {
          const v = field(k.toLowerCase());
          if (v) details[k] = v;
        }
        const r: Radio = {
          ...old,
          id: unit,
          model,
          program: old?.program || "",
          installed: old?.installed || "",
          service: field("service") || old?.service || "Unknown",
          color: old?.color || "#899196",
          details,
          reviewed: false,
        };
        radios.set(key, r);
        if (name) {
          if (assigned.has(key) && assigned.get(key) !== name)
            fail("Conflicting assignments.");
          assigned.set(key, name);
        }
        log.push((old ? "Update " : "Add ") + unit + " · " + model);
      }
    } else if (type === "program") {
      if (!name || model || field("memory", "location"))
        fail("Expected a program name and optional Device_ID.");
      if (name === factoryLabel && !id)
        fail("Factory settings requires a Device_ID.");
      if (name !== factoryLabel) {
        add(name);
        const prior = programs.get(name)!;
        programs.set(name, {
          ...prior,
          description: field("description") || prior.description,
        });
      }
      if (id) {
        const k = id.toLowerCase();
        if (assigned.has(k) && assigned.get(k) !== name)
          fail("Conflicting assignments.");
        assigned.set(k, name);
      } else log.push("Program · " + name);
    } else {
      const slot = field("location", "memory", "slot"),
        label = field("display_name", "name"),
        rx = field("frequency", "rx_mhz");
      if (!slot || (!label && !rx))
        fail("Expected memory and a name or frequency.");
      if (!name && (kind === "Inventory" || reference))
        fail("Enter a program for each channel.");
      if (!name) needsTarget = true;
      const target = name || named(destination);
      if (target.toLowerCase() === factoryLabel.toLowerCase())
        fail("Choose a named program for channel lists.");
      if (!lists.has(target)) lists.set(target, new Map());
      const list = lists.get(target)!;
      if (list.has(slot)) fail("Repeated memory in " + target);
      list.set(slot, {
        slot,
        name: label || rx,
        rx,
        fields: Object.fromEntries(
          header.map((k, j) => [k, row[j]]).filter(([, v]) => v),
        ),
      });
    }
  }
  for (const [id, name] of assigned) {
    const r = radios.get(id);
    if (!r)
      throw Error("Unknown device ID " + id + ". Check the ID in Radios.");
    const factory = name === factoryLabel;
    if (!factory) add(name);
    if (assignment(r) !== name) {
      log.push(r.id + " · " + (assignment(r) || "Unassigned") + " → " + name);
      radios.set(id, {
        ...r,
        factory,
        program: factory ? "" : name,
        installed: "",
      });
    } else log.push(r.id + " · " + name + " unchanged");
  }
  for (const [name, rows] of lists) {
    const prior = programs.get(name);
    if (reference && prior?.channels.length) {
      log.push("Skip existing list · " + name);
      continue;
    }
    const channels = [...rows.values()];
    const same =
      prior &&
      !!prior.reference === reference &&
      JSON.stringify(prior.channels) === JSON.stringify(channels);
    if (!same)
      programs.set(name, {
        ...prior,
        name,
        channels,
        reference,
        revision: reference ? "" : crypto.randomUUID(),
      });
    log.push(
      (same
        ? "Unchanged"
        : reference
          ? "Reference only"
          : prior?.channels.length
            ? "Replace list"
            : "Add list") +
        " · " +
        name +
        " · " +
        channels.length +
        " channels",
    );
  }
  return {
    next: {
      library: state.library,
      gear: state.gear,
      demo: false,
      radios: [...radios.values()],
      programs: [...programs.values()],
    },
    log,
    needsTarget,
  };
}
export type ImportProps = {
  state: State;
  names: string[];
  kind: Kind;
  initial: string;
  file: Awaited<ReturnType<typeof parse>>;
  save: (s: State) => void;
  close: () => void;
};
export function Review({
  file,
  state,
  names,
  kind,
  initial,
  save,
  close,
}: ImportProps) {
  const [target, set] = useState(initial);
  const detected = detectKind(file.keys);
  const mode = kind === "Inventory" ? detected : kind;
  if (!mode)
    return (
      <p role="alert">
        Could not identify this inventory file. Use Device_ID and Model for
        radios, Program for assignments, or Memory and Display_Name for
        channels. Mixed files need Record_Type.
      </p>
    );
  if (
    kind !== "Inventory" &&
    detected &&
    detected !== "Inventory" &&
    kind !== detected
  )
    return (
      <p role="alert">
        This looks like a {detected.toLowerCase()} file. Choose Import{" "}
        {detected.toLowerCase()} or Import inventory instead. No records were
        changed.
      </p>
    );
  let plan;
  try {
    plan = prepare(file, mode, state, target.trim());
  } catch (e) {
    return <p role="alert">{String(e)}</p>;
  }
  return (
    <>
      <h2>Review {mode.toLowerCase()}</h2>
      {mode !== kind && <aside>Detected from file headers</aside>}
      {state.demo && <p>Saving replaces the sample collection.</p>}
      {plan.needsTarget && (
        <label>
          Program
          <input
            list="targets"
            value={target}
            onChange={(e) => set(e.target.value)}
          />
          <datalist id="targets">
            {names.map((n) => (
              <option key={n}>{n}</option>
            ))}
          </datalist>
        </label>
      )}
      {mode === "Programs" ? (
        <p>
          Only changed assignments need a new programming check. This import
          keeps existing channel lists and photos.
        </p>
      ) : (
        <p>
          New assignments need a check. Replacing a program list flags
          previously confirmed radios for review. Reference files never confirm
          an installation.
        </p>
      )}
      <div className="review">
        {plan.log.map((l, i) => (
          <p key={i}>{l}</p>
        ))}
      </div>
      <footer>
        <button onClick={close}>Cancel</button>
        <button
          className="primary"
          disabled={plan.needsTarget && !target.trim()}
          onClick={() => save(plan.next)}
        >
          Confirm import
        </button>
      </footer>
    </>
  );
}
