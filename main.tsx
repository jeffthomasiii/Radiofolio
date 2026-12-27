import { createRoot } from "react-dom/client";
import { useState, useRef } from "react";
import {
  RadioTower,
  Layers,
  Radio as Signal,
  Ellipsis,
  Upload,
  Moon,
  Sun,
  Search,
  ChevronRight,
  X,
  CheckCircle2,
  Clock3,
  CircleHelp,
} from "lucide-react";
import {
  demo,
  empty,
  parse,
  status,
  State,
  Radio,
  Channel,
  Program,
} from "./data";
import { Gear } from "./gear";
import "@fontsource-variable/manrope";
import "./style.css";
const tabs = ["Radios", "Programs", "Channels", "More"];
const labels = ["Current", "Update required", "Unconfirmed"];
const key = "radiofolio-preview-1";
function App() {
  const [s, set] = useState<State>(
    () => JSON.parse(localStorage.getItem(key) || "null") || demo,
  );
  const [dark, theme] = useState(localStorage.theme === "dark");
  const [tab, go] = useState(0),
    [filter, select] = useState(""),
    [q, search] = useState("");
  const dialog = useRef<HTMLDialogElement>(null),
    input = useRef<HTMLInputElement>(null);
  const [item, show] = useState<{
    radio?: Radio;
    program?: Program;
    channel?: Channel;
    radios?: Radio[];
    channels?: Channel[];
    message?: string;
  }>({});
  const [name, rename] = useState("");
  function open(data: typeof item) {
    show(data);
    dialog.current?.showModal();
    dialog.current?.scrollTo(0, 0);
  }
  function close() {
    dialog.current?.close();
  }
  function save(next: State) {
    try {
      localStorage.setItem(key, JSON.stringify(next));
      set(next);
      close();
      search("");
      select("");
    } catch {
      open({ message: "Local storage full. No changes saved." });
    }
  }
  function change(r: Radio, edits: Partial<Radio>) {
    save({
      ...s,
      radios: s.radios.map((x) => (x === r ? { ...x, ...edits } : x)),
    });
  }
  function match(...values: string[]) {
    return values.join(" ").toLowerCase().includes(q.trim().toLowerCase());
  }
  const radios = s.radios.filter(
    (r) =>
      (!filter || status(r, s) === filter) &&
      match(r.id, r.model, r.program, r.service),
  );
  const programs = s.programs.filter((p) =>
    match(
      p.name,
      ...s.radios.filter((r) => r.program === p.name).map((r) => r.id),
    ),
  );
  const channels = s.programs.flatMap((p) =>
    p.channels
      .filter((c) => match(c.name, c.slot, c.rx, p.name))
      .map((c) => ({ p, c })),
  );
  const r = item.radio,
    p = item.program,
    c = item.channel;
  const base = s.demo ? empty : s;
  const prior = base.programs.find((x) => x.name === name.trim());
  const collision = item.radios?.some((a) =>
    base.radios.some((b) => a.id === b.id),
  );
  const row = (title: string, sub: string, click: () => void, id: string) => (
    <button className="row" key={id} onClick={click}>
      <span>
        {title}
        <small>{sub}</small>
      </span>
      <ChevronRight />
    </button>
  );
  const channel = (p: Program, c: Channel) =>
    row(
      c.slot + " · " + c.name,
      [p.name, c.rx].filter(Boolean).join(" · "),
      () => open({ program: p, channel: c }),
      JSON.stringify([p.name, c.slot]),
    );
  const badge = (r: Radio) => (
    <span className={"badge b" + labels.indexOf(status(r, s))}>
      {status(r, s)}
    </span>
  );
  const upload = (
    <button className="primary" onClick={() => input.current?.click()}>
      <Upload /> Import
    </button>
  );
  return (
    <div className={dark ? "dark" : ""}>
      <header>
        <div>
          <strong>
            <RadioTower />
            Radiofolio
          </strong>
          <nav>
            {[Signal, Layers, RadioTower, Ellipsis].map((Icon, i) => (
              <button
                key={i}
                aria-current={i === tab ? "page" : undefined}
                onClick={() => {
                  go(i);
                  select("");
                  search("");
                }}
              >
                <Icon />
                {tabs[i]}
              </button>
            ))}
          </nav>
          <button
            aria-label="Toggle theme"
            onClick={() => {
              localStorage.theme = dark ? "light" : "dark";
              theme(!dark);
            }}
          >
            {dark ? <Sun /> : <Moon />}
          </button>
          {upload}
        </div>
      </header>
      <input
        hidden
        type="file"
        ref={input}
        accept=".xlsx,.csv,.txt"
        onChange={async (e) => {
          const file = e.target.files?.[0];
          e.target.value = "";
          if (!file) return;
          try {
            rename(file.name.replace(/\.[^.]+$/, ""));
            open(await parse(file));
          } catch (error) {
            open({ message: String(error) });
          }
        }}
      />
      <main>
        <aside>
          {s.demo ? "Sample collection" : "Local collection"} ·{" "}
          {s.radios.length} radios
        </aside>
        <h1>{["My radios", "Programs", "Channels", "More"][tab]}</h1>
        {tab === 0 && (
          <section>
            {[CheckCircle2, Clock3, CircleHelp].map((Icon, i) => (
              <button
                key={i}
                aria-pressed={filter === labels[i]}
                onClick={() => select(filter === labels[i] ? "" : labels[i])}
              >
                <Icon />
                <b>
                  {s.radios.filter((r) => status(r, s) === labels[i]).length}
                </b>
                <small>{labels[i]}</small>
              </button>
            ))}
          </section>
        )}
        {tab !== 3 && (
          <label>
            <Search />
            <input
              type="search"
              placeholder={
                [
                  "Search radios, models or programs",
                  "Search programs or radio IDs",
                  "Search channels, slots or frequencies",
                ][tab]
              }
              value={q}
              onChange={(e) => search(e.target.value)}
            />
          </label>
        )}
        {tab === 0 && (
          <article>
            {radios.map((r) => (
              <button
                className="card"
                key={r.id}
                onClick={() => open({ radio: r })}
              >
                <figure>
                  <Gear color={r.color} mobile={r.model.includes("50V2")} />
                </figure>
                <span className="info">
                  <b>{r.id}</b>
                  <small>
                    {r.model} · {r.service}
                  </small>
                  <small>{r.program || "No program"}</small>
                  {badge(r)}
                </span>
              </button>
            ))}
          </article>
        )}
        {tab === 1 &&
          programs.map((p) =>
            row(
              p.name,
              p.channels.length +
                " channels · " +
                (s.radios
                  .filter((r) => r.program === p.name)
                  .map((r) => r.id)
                  .join(", ") || "No radios"),
              () => open({ program: p }),
              p.name,
            ),
          )}
        {tab === 2 && channels.map(({ c, p }) => channel(p, c))}
        {tab < 3 && ![radios, programs, channels][tab].length && (
          <p>No matches. Clear filters or import a file.</p>
        )}
        {tab === 3 && (
          <>
            <h2>Import records</h2>
            <p>
              Choose CSV, delimited TXT or the first sheet of an XLSX file.
              Quantity rows split into numbered IDs. Use Device_ID, Model,
              Service and Program. For channels use Location, Name and Frequency
              or Memory, Display_Name and RX_MHz.
            </p>
            {upload}
            <h2>About this preview</h2>
            <p>
              Data stays in this browser. Clearing site data removes it. Keep
              your source files. Current means you marked the assigned program
              as installed. Radiofolio cannot read or program hardware.
            </p>
          </>
        )}
      </main>
      <dialog ref={dialog}>
        <button className="close" aria-label="Close" onClick={close}>
          <X />
        </button>
        {r && (
          <>
            <Gear color={r.color} mobile={r.model.includes("50V2")} />
            <h2>{r.id}</h2>
            <p>
              {r.model} · {r.service}
            </p>
            {badge(r)}
            <h3>Assigned program</h3>
            <select
              aria-label="Assigned program"
              value={r.program}
              onChange={(e) =>
                change(r, { program: e.target.value, installed: "" })
              }
            >
              <option value="">Unassigned</option>
              {Array.from(
                new Set([...s.programs.map((x) => x.name), r.program]),
              )
                .filter(Boolean)
                .map((n) => (
                  <option key={n}>{n}</option>
                ))}
            </select>
            {s.programs
              .filter((x) => x.name === r.program)
              .map((x) => (
                <div key={x.name}>
                  {row(
                    "View channels",
                    x.channels.length + " memories",
                    () => open({ program: x }),
                    x.name,
                  )}
                  <p>Manual record only. No hardware readback.</p>
                  <button
                    className="primary"
                    onClick={() =>
                      change(r, {
                        installed: status(r, s) === "Current" ? "" : x.revision,
                      })
                    }
                  >
                    {status(r, s) === "Current"
                      ? "Clear confirmation"
                      : "Mark current"}
                  </button>
                </div>
              ))}
          </>
        )}
        {p && (
          <>
            <aside>{p.name}</aside>
            <h2>{c ? c.slot + " · " + c.name : "Assigned radios"}</h2>
            {s.radios
              .filter((x) => x.program === p.name)
              .map((x) =>
                row(x.id, status(x, s), () => open({ radio: x }), x.id),
              )}
            {c ? (
              Object.entries(c.fields).map(([k, v]) => (
                <p key={k}>
                  {k} · {v || "—"}
                </p>
              ))
            ) : (
              <>
                <h3>Channels · Read only</h3>
                {p.channels.map((x) => channel(p, x))}
              </>
            )}
          </>
        )}
        {item.message && <p>{item.message}</p>}
        {(item.radios || item.channels) && (
          <>
            <h2>Review import</h2>
            {s.demo && <p>This replaces the sample collection.</p>}
            {item.radios && (
              <>
                <p>
                  {item.radios.length} radios ·{" "}
                  {item.radios
                    .slice(0, 4)
                    .map((x) => x.id)
                    .join(", ")}
                </p>
                {collision && <p>Duplicate device ID. Choose unique IDs.</p>}
                <button
                  disabled={collision}
                  className="primary"
                  onClick={() =>
                    save({ ...base, radios: base.radios.concat(item.radios!) })
                  }
                >
                  Add radios
                </button>
              </>
            )}
            {item.channels && (
              <>
                <p>
                  {item.channels.length} channels ·{" "}
                  {item.channels
                    .slice(0, 4)
                    .map((x) => x.name)
                    .join(", ")}
                </p>
                <label>
                  Program
                  <input
                    value={name}
                    onChange={(e) => rename(e.target.value)}
                  />
                </label>
                {prior && (
                  <p>
                    Replaces the current channel list. Previously confirmed
                    radios will need updating. No older file is retained.
                  </p>
                )}
                <button
                  disabled={!name.trim()}
                  className="primary"
                  onClick={() =>
                    save({
                      ...base,
                      programs: [
                        ...base.programs.filter((x) => x !== prior),
                        {
                          name: name.trim(),
                          channels: item.channels!,
                          revision: crypto.randomUUID(),
                        },
                      ],
                    })
                  }
                >
                  {prior ? "Replace program" : "Add program"}
                </button>
              </>
            )}
          </>
        )}
      </dialog>
    </div>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
