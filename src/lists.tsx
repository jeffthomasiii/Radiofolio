import { useState } from "react";
import { Channel, Program, Radio, alias } from "./data";
export function Pages({
  rows,
  size = 16,
  start = 0,
}: {
  rows: React.ReactNode[];
  size?: number;
  start?: number;
}) {
  const [index, set] = useState(start);
  const max = Math.ceil(rows.length / size),
    n = Math.min(index, Math.max(0, max - 1));
  return (
    <>
      {max > 1 && (
        <div className="pager">
          <button disabled={!n} onClick={() => set(n - 1)}>
            Previous
          </button>
          <small>
            {n + 1} / {max} · {rows.length} items
          </small>
          <button disabled={n + 1 >= max} onClick={() => set(n + 1)}>
            Next
          </button>
        </div>
      )}
      <div className="tiles">{rows.slice(n * size, n * size + size)}</div>
    </>
  );
}
export function ProgramView({
  p,
  radios,
  show,
  attach,
  edit,
}: {
  p: Program;
  radios: Radio[];
  show: (c: Channel) => void;
  attach: () => void;
  edit: (r: Radio) => void;
}) {
  const [q, search] = useState("");
  const channels = p.channels.filter((c) =>
    [c.slot, c.name, c.rx].join(" ").toLowerCase().includes(q.toLowerCase()),
  );
  return (
    <>
      <aside>{p.reference ? "Reference only" : "Program"}</aside>
      <h2>{p.name}</h2>
      {p.description && <p>{p.description}</p>}
      <details>
        <summary>Assigned radios · {radios.length}</summary>
        <div className="chips">
          {radios.map((r) => (
            <button key={r.id} onClick={() => edit(r)}>
              {r.id}
            </button>
          ))}
        </div>
      </details>
      <div className="actions">
        <b>Channels · {p.channels.length}</b>
        <button className="download" onClick={attach}>
          Import channels
        </button>
      </div>
      <small>
        View only in Radiofolio. Check the radio separately for transmit
        settings.
      </small>
      {!!p.channels.length && (
        <>
          <label>
            <input
              type="search"
              placeholder="Find a channel"
              value={q}
              onChange={(e) => search(e.target.value)}
            />
          </label>
          {!channels.length && <p>No matches</p>}
          <Pages
            key={q}
            size={6}
            rows={channels.map((c) => (
              <button className="row" key={c.slot} onClick={() => show(c)}>
                <span>
                  {c.slot} · {c.name}
                  <small>{c.rx}</small>
                </span>
              </button>
            ))}
          />
        </>
      )}
    </>
  );
}
export function NewProgram({
  names,
  save,
  close,
  demo,
}: {
  names: string[];
  save: (p: Program) => void;
  close: () => void;
  demo: boolean;
}) {
  const [title, set] = useState(""),
    [description, describe] = useState("");
  const name = alias(title);
  const duplicate =
    name.toLowerCase() === "factory settings" ||
    names.some((n) => n.toLowerCase() === name.toLowerCase());
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (!duplicate && name)
          save({ name, description, channels: [], revision: "" });
      }}
    >
      <h2>Add program</h2>
      {demo && (
        <p>
          Creating a program starts your own collection and replaces the
          samples.
        </p>
      )}
      <label>
        Program name
        <input required value={title} onChange={(e) => set(e.target.value)} />
      </label>
      <label>
        Description
        <textarea
          value={description}
          onChange={(e) => describe(e.target.value)}
        />
      </label>
      {duplicate && <p>This program already exists.</p>}
      <footer>
        <button type="button" onClick={close}>
          Cancel
        </button>
        <button className="primary" disabled={!name || duplicate}>
          Save program
        </button>
      </footer>
    </form>
  );
}
