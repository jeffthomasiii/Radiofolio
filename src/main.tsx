import { Tour } from "./tour";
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
import { extras } from "./data";
import { restore, persist } from "./storage";
import {
  Picture,
  Editor,
  Welcome,
  Terms,
  termsKey,
  DownloadCSV,
} from "./collection";
import "@fontsource-variable/manrope";
import "./style.css";
const tabs = ["Radios", "Programs", "Channels", "More"];
const labels = ["Current", "Update required", "Unconfirmed"];
function App({ initial }: { initial: State }) {
  const [s, set] = useState(initial);
  const [step, guide] = useState(-1);
  const [welcome, tour] = useState(!localStorage.getItem(termsKey));
  const [dark, theme] = useState(localStorage.theme === "dark");
  const [tab, go] = useState(0),
    [filter, select] = useState(""),
    [q, search] = useState("");
  const dialog = useRef<HTMLDialogElement>(null),
    input = useRef<HTMLInputElement>(null);
  const [item, show] = useState<{
    radio?: Radio;
    edit?: boolean;
    terms?: boolean;
    program?: Program;
    channel?: Channel;
    references?: Program[];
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
  async function save(next: State) {
    try {
      await persist(next);
      set(next);
      close();
      search("");
      select("");
    } catch {
      open({
        message: "Browser storage unavailable or full. No changes saved.",
      });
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
      match(
        r.id,
        r.model,
        r.program,
        r.service,
        r.details?.Owner || "",
        r.details?.Serial_Number || "",
      ),
  );
  const catalog: Program[] = [...s.programs];
  for (const radio of s.radios)
    if (radio.program && !catalog.some((p) => p.name === radio.program))
      catalog.push({ name: radio.program, channels: [], revision: "" });
  const requested = useRef("");
  function attach(program: string) {
    requested.current = program;
    input.current?.click();
  }
  function startStep(i: number) {
    guide(i);
    go([0, 0, 1, 2, 3][i] ?? 0);
    search("");
    select("");
  }
  const programs = catalog.filter((p) =>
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
  const incoming =
    item.references?.filter(
      (p) => !base.programs.some((x) => x.name === p.name),
    ) || [];
  const collision = item.radios?.some((a) =>
    base.radios.some((b) => a.id.toLowerCase() === b.id.toLowerCase()),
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
      [p.name, p.reference ? "Reference only" : "", c.rx]
        .filter(Boolean)
        .join(" · "),
      () => open({ program: p, channel: c }),
      JSON.stringify([p.name, c.slot]),
    );
  const badge = (r: Radio) => (
    <span className={"badge b" + labels.indexOf(status(r, s))}>
      {status(r, s)}
    </span>
  );
  const upload = (
    <button className="primary" onClick={() => attach("")}>
      <Upload /> Import
    </button>
  );
  return (
    <div className={dark ? "dark" : ""}>
      {welcome ? (
        <Welcome
          finish={() => {
            tour(false);
            startStep(0);
          }}
        />
      ) : (
        <>
          <div inert={step >= 0} className={step >= 0 ? "touring" : ""}>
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
                  rename(
                    requested.current || file.name.replace(/\.[^.]+$/, ""),
                  );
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
              <div className="actions">
                <h1>
                  {
                    [
                      s.demo ? "Sample radios" : "My radios",
                      "Programs",
                      "Channels",
                      "More",
                    ][tab]
                  }
                </h1>
                {tab === 0 && (
                  <button
                    className="download"
                    onClick={() => open({ edit: true })}
                  >
                    + Add radio
                  </button>
                )}
              </div>
              {s.demo && (
                <div className="notice">
                  <b>Demo · Fictional records</b>
                  <small>
                    Adding your first radio or importing a file replaces these
                    samples.
                  </small>
                </div>
              )}
              {tab === 0 && (
                <section>
                  {[CheckCircle2, Clock3, CircleHelp].map((Icon, i) => (
                    <button
                      key={i}
                      aria-pressed={filter === labels[i]}
                      onClick={() =>
                        select(filter === labels[i] ? "" : labels[i])
                      }
                    >
                      <Icon />
                      <b>
                        {
                          s.radios.filter((r) => status(r, s) === labels[i])
                            .length
                        }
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
                        <Picture radio={r} />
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
                    (p.channels.length
                      ? p.channels.length +
                        (p.reference ? " reference channels" : " channels")
                      : "Channel file needed") +
                      " · " +
                      (s.radios
                        .filter((r) => r.program === p.name)
                        .map((r) => r.id)
                        .join(", ") || "No radios"),
                    () => open({ program: p }),
                    p.name,
                  ),
                )}
              {tab === 1 && !catalog.length && (
                <div className="panel">
                  <h2>No assignments yet</h2>
                  <p>Add a Program to a radio or import a channel file.</p>
                  {upload}
                </div>
              )}
              {tab === 2 &&
                !q &&
                (!catalog.length ||
                  catalog.some((p) => !p.channels.length)) && (
                  <div className="panel">
                    <h3>
                      {channels.length
                        ? "Missing channel files"
                        : "Add channel lists"}
                    </h3>
                    <p>
                      Inventory files contain assignments only. Select a program
                      to import its CSV, XLSX or delimited TXT. For a combined
                      reference CSV, use Import.
                    </p>
                    {catalog
                      .filter((p) => !p.channels.length)
                      .map((p) =>
                        row(
                          p.name,
                          "Choose channel file",
                          () => attach(p.name),
                          p.name,
                        ),
                      )}
                    {!catalog.length && upload}
                  </div>
                )}
              {tab === 2 && channels.map(({ c, p }) => channel(p, c))}
              {tab < 3 &&
                (q || tab === 0) &&
                ![radios, programs, channels][tab].length && (
                  <p>No matches. Clear filters or import a file.</p>
                )}
              {tab === 3 && (
                <>
                  <div className="panel">
                    <h2>Import records</h2>
                    <p>
                      Supported formats{" "}
                      <b>CSV, XLSX (first sheet) and delimited TXT</b>. Up to 3
                      MB and 5,000 rows per file.
                    </p>
                    <div className="actions">
                      {upload}
                      <DownloadCSV />
                    </div>
                    <h3>Radio inventory</h3>
                    <p>
                      Replace the example row with your radios. Keep the headers
                      and use a unique Device_ID and Model for each radio. Other
                      fields can stay blank. Format IDs and firmware as text to
                      preserve zeros. Quantity, if added, creates numbered
                      units.
                    </p>
                    <p>
                      Use the exact program name to link a radio to its channel
                      file. Import adds new IDs. Edit existing radios from
                      Radios.
                    </p>
                    <h3>Read-only channels</h3>
                    <p>
                      Use Location, Name and Frequency or Memory, Display_Name
                      and RX_MHz. Import one program at a time.
                    </p>
                  </div>
                  <div className="panel">
                    <h2>Local inventory</h2>
                    <DownloadCSV radios={s.radios} />
                    <p>
                      Includes radio details and assignments. Excludes photos,
                      channel lists and current confirmations. Keep your
                      originals.
                    </p>
                  </div>
                  <div className="panel">
                    <h2>Help</h2>
                    {row(
                      "Replay tour",
                      "Five quick steps",
                      () => startStep(0),
                      "tour",
                    )}
                    {row(
                      "Terms of service",
                      "Accepted " +
                        new Date(
                          localStorage.getItem(termsKey)!,
                        ).toLocaleDateString(),
                      () => open({ terms: true }),
                      "terms",
                    )}
                  </div>
                  <h2>About this preview</h2>
                  <p>
                    Data stays in this browser. Clearing site data removes it.
                    Keep your source files. Current means you marked the
                    assigned program as installed. Radiofolio cannot read or
                    program hardware.
                  </p>
                </>
              )}
            </main>
            <dialog ref={dialog}>
              <button className="close" aria-label="Close" onClick={close}>
                <X />
              </button>
              {item.terms && <Terms />}
              {item.edit && (
                <Editor
                  original={r}
                  state={s}
                  commit={(radio) =>
                    r
                      ? change(r, radio)
                      : save({ ...base, radios: [...base.radios, radio] })
                  }
                />
              )}
              {r && !item.edit && (
                <>
                  <Picture radio={r} />
                  <h2>{r.id}</h2>
                  <p>
                    {r.model} · {r.service}
                  </p>
                  {badge(r)}
                  <button
                    className="download"
                    onClick={() => open({ radio: r, edit: true })}
                  >
                    Edit radio
                  </button>
                  {extras.map(
                    (k) =>
                      r.details?.[k] && (
                        <p key={k}>
                          <b>{k.replaceAll("_", " ")}</b>
                          <br />
                          {r.details[k]}
                        </p>
                      ),
                  )}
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
                      new Set([...catalog.map((x) => x.name), r.program]),
                    )
                      .filter(Boolean)
                      .map((n) => (
                        <option key={n}>{n}</option>
                      ))}
                  </select>
                  {catalog
                    .filter((x) => x.name === r.program)
                    .map((x) => (
                      <div key={x.name}>
                        {!x.channels.length ? (
                          <button
                            className="primary"
                            onClick={() => attach(x.name)}
                          >
                            Import channels
                          </button>
                        ) : (
                          row(
                            x.reference
                              ? "View reference channels"
                              : "View channels",
                            x.channels.length + " memories",
                            () => open({ program: x }),
                            x.name,
                          )
                        )}
                        {x.revision && !x.reference && (
                          <>
                            <p>Manual record only. No hardware readback.</p>
                            <button
                              className="primary"
                              onClick={() =>
                                change(r, {
                                  installed:
                                    status(r, s) === "Current"
                                      ? ""
                                      : x.revision,
                                })
                              }
                            >
                              {status(r, s) === "Current"
                                ? "Clear confirmation"
                                : "Mark current"}
                            </button>
                          </>
                        )}
                      </div>
                    ))}
                </>
              )}
              {p && (
                <>
                  <aside>{p.name}</aside>
                  {p.reference && (
                    <p>Reference only · Device contents unverified</p>
                  )}
                  {!c && (!p.channels.length || p.reference) && (
                    <button className="primary" onClick={() => attach(p.name)}>
                      Import channel file
                    </button>
                  )}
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
              {item.references && (
                <>
                  <h2>Review channel references</h2>
                  <p>
                    Reference lists do not verify installations. Existing
                    channel files are preserved.
                  </p>
                  {s.demo && <p>This replaces the sample collection.</p>}
                  {item.references.map((x) => (
                    <p key={x.name}>
                      <b>{x.name}</b> · {x.channels.length} channels ·{" "}
                      {incoming.includes(x)
                        ? base.radios.filter((r) => r.program === x.name)
                            .length + " linked radios"
                        : "Already loaded · skipped"}
                    </p>
                  ))}
                  <button
                    disabled={!incoming.length}
                    className="primary"
                    onClick={async () => {
                      await save({
                        ...base,
                        programs: [...base.programs, ...incoming],
                      });
                      go(1);
                    }}
                  >
                    Add references
                  </button>
                </>
              )}
              {item.message && <p>{item.message}</p>}
              {(item.radios || item.channels) && (
                <>
                  <h2>Review import</h2>
                  {s.demo && <p>This replaces the sample collection.</p>}
                  {item.radios && (
                    <p>
                      Program names will appear automatically. Import channel
                      files separately to see memories.
                    </p>
                  )}
                  {item.radios && (
                    <>
                      <p>
                        {item.radios.length} radios ·{" "}
                        {item.radios
                          .slice(0, 4)
                          .map((x) => x.id)
                          .join(", ")}
                      </p>
                      {collision && (
                        <p>Duplicate device ID. Choose unique IDs.</p>
                      )}
                      <button
                        disabled={collision}
                        className="primary"
                        onClick={() =>
                          save({
                            ...base,
                            radios: base.radios.concat(item.radios!),
                          })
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
                        <datalist id="assignments">
                          {catalog.map((p) => (
                            <option key={p.name}>{p.name}</option>
                          ))}
                        </datalist>
                        <input
                          list="assignments"
                          value={name}
                          onChange={(e) => rename(e.target.value)}
                        />
                      </label>
                      {prior && (
                        <p>
                          Replaces the current channel list. Previously
                          confirmed radios will need updating. No older file is
                          retained.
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
          {step >= 0 && (
            <Tour step={step} move={startStep} hasRadio={s.radios.length > 0} />
          )}
        </>
      )}
    </div>
  );
}
const root = createRoot(document.getElementById("root")!);
restore()
  .then((initial) => root.render(<App initial={initial} />))
  .catch(() =>
    root.render(
      <main>
        <h1>Radiofolio</h1>
        <p>
          Unable to open local data. Allow browser storage and reload. Keep
          existing data until you have a backup.
        </p>
      </main>,
    ),
  );
