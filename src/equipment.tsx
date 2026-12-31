import { owners, conditions, quantityPattern } from "./data";
import { code, key } from "./gearCsv";
import { useState } from "react";
import { type Equipment, type State, categories, type Radio } from "./data";
import {
  Cable,
  Headphones,
  RadioTower,
  BatteryCharging,
  Box,
  Gauge,
  Plug,
  Zap,
  Camera,
} from "lucide-react";
import { photo } from "./photo";

const symbols = [
  RadioTower,
  Zap,
  Gauge,
  Headphones,
  BatteryCharging,
  Cable,
  Plug,
  Box,
];
export function GearList({
  state,
  edit,
  query,
}: {
  state: State;
  edit: (item: Equipment) => void;
  query: string;
}) {
  const [owner, filterOwner] = useState(""),
    [condition, filterCondition] = useState(""),
    [unlinked, onlyUnlinked] = useState(false);
  const [filter, setFilter] = useState("");
  const all = state.gear || [];
  const rows = all
    .map((item) => ({
      item,
      links: state.radios
        .filter((r) => r.gearIds?.includes(item.id))
        .map((r) => r.id),
    }))
    .filter(
      ({ item, links }) =>
        (!filter || filter === item.category) &&
        (!owner || (item.ownership || "Unknown") === owner) &&
        (!condition || (item.condition || "Unknown") === condition) &&
        (!unlinked || !links.length) &&
        [
          code(item),
          item.name,
          item.category,
          item.notes,
          item.location,
          item.condition,
          item.ownership,
          ...links,
        ]
          .join(" ")
          .toLowerCase()
          .includes(query.trim().toLowerCase()),
    );
  return (
    <>
      <div className="gearFilter">
        <select
          aria-label="Gear category"
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
        >
          <option value="">All gear ({all.length})</option>
          {categories.map((c) => (
            <option key={c} value={c}>
              {c} ({all.filter((i) => i.category === c).length})
            </option>
          ))}
        </select>
        <small>
          {rows.length} {rows.length === 1 ? "record" : "records"}
        </small>
      </div>
      {all.length > 0 && (
        <details className="gearOptions">
          <summary>
            Filter by status or links
            {owner || condition || unlinked ? " · Active" : ""}
          </summary>
          <div className="pair">
            <label>
              Ownership
              <select
                value={owner}
                onChange={(e) => filterOwner(e.target.value)}
              >
                <option value="">All</option>
                {owners.map((x) => (
                  <option key={x}>{x}</option>
                ))}
              </select>
            </label>
            <label>
              Condition
              <select
                value={condition}
                onChange={(e) => filterCondition(e.target.value)}
              >
                <option value="">All</option>
                {conditions.map((x) => (
                  <option key={x}>{x}</option>
                ))}
              </select>
            </label>
          </div>
          <label className="check">
            <input
              type="checkbox"
              checked={unlinked}
              onChange={(e) => onlyUnlinked(e.target.checked)}
            />
            Unlinked only
          </label>
          <button
            onClick={() => {
              filterOwner("");
              filterCondition("");
              onlyUnlinked(false);
              setFilter("");
            }}
          >
            Reset filters
          </button>
        </details>
      )}
      {!all.length ? (
        <div className="panel">
          <h2>Antennas & accessories</h2>
          <p>
            Add each physical item once. Link a shared antenna, power supply or
            meter to as many radios as you use it with.
          </p>
        </div>
      ) : !rows.length ? (
        <p>No matching gear.</p>
      ) : (
        <div className="gearRows">
          {rows.map(({ item, links }) => {
            const Icon = symbols[categories.indexOf(item.category)] || Box;
            return (
              <button className="row" key={item.id} onClick={() => edit(item)}>
                <figure>
                  {item.photo ? <img src={item.photo} alt="" /> : <Icon />}
                </figure>
                <span>
                  {item.name}
                  <small>
                    {item.category} · Qty {item.quantity || "1"}
                  </small>
                  <small>
                    {!item.ownership || item.ownership === "Unknown"
                      ? "Ownership unknown"
                      : item.ownership}{" "}
                    ·{" "}
                    {!item.condition || item.condition === "Unknown"
                      ? "Condition unknown"
                      : item.condition}
                    {item.location ? " · " + item.location : ""}
                  </small>
                  <small>
                    {links.length
                      ? "Linked to " + links.join(", ")
                      : "Unlinked"}
                  </small>
                </span>
              </button>
            );
          })}
        </div>
      )}
    </>
  );
}
export function GearEditor({
  original,
  state,
  save,
  close,
}: {
  original?: Equipment;
  state: State;
  save: (s: State) => Promise<void>;
  close: () => void;
}) {
  const [item, set] = useState<Equipment>(
    () =>
      original || {
        id: crypto.randomUUID(),
        name: "",
        quantity: "1",
        ownership: "Owned",
        condition: "Unknown",
        category: categories[0],
        notes: "",
      },
  );
  const [links, select] = useState(() =>
    state.radios.filter((r) => r.gearIds?.includes(item.id)).map((r) => r.id),
  );
  const [busy, wait] = useState(false),
    [error, warn] = useState(""),
    [remove, confirm] = useState(false);
  const all = state.gear || [];
  const conflict = all.some(
    (g) => g.id !== item.id && key(code(g)) === key(code(item)),
  );
  const invalid =
    conflict ||
    !code(item).trim() ||
    !quantityPattern.test(item.quantity ?? "1");
  function commit() {
    if (busy || (!remove && (invalid || !item.name.trim()))) return;
    const entry = {
      ...item,
      code: code(item).trim(),
      name: item.name.trim(),
      quantity: item.quantity || "1",
    };
    const gear = remove
      ? all.filter((x) => x.id !== item.id)
      : original
        ? all.map((x) => (x.id === item.id ? entry : x))
        : [...all, entry];
    const radios = state.radios.map((r) => {
      const ids = (r.gearIds || []).filter((id) => id !== item.id);
      if (!remove && links.includes(r.id)) ids.push(item.id);
      return { ...r, gearIds: ids };
    });
    wait(true);
    void save({ ...state, gear, radios });
  }
  if (remove)
    return (
      <>
        <h2>Remove {item.name}?</h2>
        <p>
          This deletes the gear record and its links. Your radios and
          programming stay unchanged.
        </p>
        <footer>
          <button onClick={() => confirm(false)}>Cancel</button>
          <button className="primary" disabled={busy} onClick={commit}>
            Remove gear
          </button>
        </footer>
      </>
    );
  return (
    <form
      className="equipment"
      onSubmit={(e) => {
        e.preventDefault();
        commit();
      }}
    >
      <h2>{original ? "Edit gear" : "Add gear"}</h2>
      <label>
        Item name
        <input
          required
          maxLength={150}
          placeholder="Model or unique label"
          value={item.name}
          onChange={(e) => set({ ...item, name: e.target.value })}
        />
      </label>
      <label>
        Category
        <select
          value={item.category}
          onChange={(e) => set({ ...item, category: e.target.value })}
        >
          {categories.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
      </label>
      <div className="pair">
        <label>
          Gear ID
          <input
            placeholder="Auto"
            value={item.code ?? (original ? item.id : "")}
            onChange={(e) => set({ ...item, code: e.target.value })}
          />
        </label>
        <label>
          Quantity
          <input
            value={item.quantity ?? "1"}
            onChange={(e) => set({ ...item, quantity: e.target.value })}
          />
        </label>
      </div>
      {conflict && <small role="alert">Gear ID already in use.</small>}
      {!quantityPattern.test(item.quantity ?? "1") && (
        <small role="alert">
          Use a whole number such as 2, 2+, 2 inferred or 2 sets.
        </small>
      )}
      <div className="pair">
        <label>
          Ownership status
          <select
            aria-label="Ownership status"
            value={item.ownership || "Unknown"}
            onChange={(e) => set({ ...item, ownership: e.target.value })}
          >
            {owners.map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
        </label>
        <label>
          Condition
          <select
            value={
              !item.condition || item.condition === "Unknown"
                ? "Condition unknown"
                : item.condition
            }
            onChange={(e) => set({ ...item, condition: e.target.value })}
          >
            {conditions.map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
        </label>
      </div>
      <label>
        Storage location
        <input
          value={item.location || ""}
          placeholder="Office, vehicle or gear bag"
          onChange={(e) => set({ ...item, location: e.target.value })}
        />
      </label>
      {(item.sourceStatus || item.evidence) && (
        <small>
          Source ·{" "}
          {[item.sourceStatus, item.evidence].filter(Boolean).join(" · ")}
        </small>
      )}
      <label>
        Notes
        <textarea
          placeholder="Location, serial number, connector or use"
          value={item.notes}
          onChange={(e) => set({ ...item, notes: e.target.value })}
        />
      </label>
      {item.photo && (
        <figure>
          <img className="photo" src={item.photo} alt={item.name} />
        </figure>
      )}
      <label className="picker">
        <Camera />
        {item.photo ? "Replace gear photo" : "Add gear photo"}
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp"
          disabled={busy}
          onChange={async (e) => {
            const f = e.target.files?.[0];
            e.target.value = "";
            if (!f) return;
            wait(true);
            warn("");
            try {
              const src = await photo(f);
              set((i) => ({ ...i, photo: src }));
            } catch {
              warn("Choose a JPG, PNG or WebP up to 15 MB.");
            } finally {
              wait(false);
            }
          }}
        />
      </label>
      {item.photo && (
        <button
          type="button"
          onClick={() => set({ ...item, photo: undefined })}
        >
          Remove photo
        </button>
      )}
      {error && <p role="alert">{error}</p>}
      <h3>Linked radios · {links.length}</h3>
      {state.demo ? (
        <small>
          Your gear stays when you replace the sample radios. Add your own
          radios to link them.
        </small>
      ) : (
        state.radios.map((r) => (
          <label key={r.id} className="check libraryCheck">
            <input
              type="checkbox"
              checked={links.includes(r.id)}
              onChange={(e) =>
                select(
                  e.target.checked
                    ? [...links, r.id]
                    : links.filter((id) => id !== r.id),
                )
              }
            />
            <span>
              {r.id}
              <small>{r.model}</small>
            </span>
          </label>
        ))
      )}
      {original && (
        <button
          type="button"
          disabled={busy}
          onClick={() => {
            confirm(true);
            document.querySelector("dialog")?.scrollTo(0, 0);
          }}
        >
          Remove gear…
        </button>
      )}
      <footer>
        <button type="button" onClick={close}>
          Cancel
        </button>
        <button
          className="primary"
          disabled={busy || invalid || !item.name.trim()}
        >
          Save gear
        </button>
      </footer>
    </form>
  );
}
export function GearLinks({
  radio,
  state,
  update,
}: {
  radio: Radio;
  state: State;
  update: (r: Radio) => void;
}) {
  const ids = radio.gearIds || [];
  return (
    <details>
      <summary>Linked gear · {ids.length}</summary>
      {!state.gear?.length ? (
        <small>Add antennas and accessories in the Gear tab.</small>
      ) : (
        state.gear.map((g) => (
          <label className="check libraryCheck" key={g.id}>
            <input
              type="checkbox"
              checked={ids.includes(g.id)}
              onChange={(e) =>
                update({
                  ...radio,
                  gearIds: e.target.checked
                    ? [...ids, g.id]
                    : ids.filter((id) => id !== g.id),
                })
              }
            />
            <span>
              {g.name}
              <small>
                {g.category} · Qty {g.quantity || "1"} ·{" "}
                {g.ownership || "Unknown"} · {g.condition || "Unknown"}
              </small>
            </span>
          </label>
        ))
      )}
    </details>
  );
}
