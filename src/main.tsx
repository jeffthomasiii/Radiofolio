import { GearReview, GearTools } from "./gearCsv";
import { GearEditor, GearList } from "./equipment";
import { type Equipment } from "./data";
import { BriefcaseBusiness } from "lucide-react";
import { ImageLibrary, images } from "./library";
import { Device } from "./device";
import { Transfer } from "./transfer";
import { assignment, factoryLabel } from "./data";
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
  Ellipsis as NoneIcon,
  Factory,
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
import { normalize, standard } from "./data";
import { Imports, Review, kinds } from "./imports";
import { NewProgram, ProgramView, Pages } from "./lists";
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
const tabs = ["Radios", "Programs", "Channels", "Gear", "More"];
const labels = [
  "Current",
  "Update required",
  "Needs check",
  "Unassigned",
  factoryLabel,
];
function gearSummary(r: Radio, s: State) {
  const count = r.gearIds?.length || 0;
  const antennas =
    s.gear?.filter((g) => g.category === "Antenna" && r.gearIds?.includes(g.id))
      .length || 0;
  return (
    count +
    " gear " +
    (count === 1 ? "item" : "items") +
    (antennas
      ? " · " + antennas + (antennas === 1 ? " antenna" : " antennas")
      : "")
  );
}
function App({ initial }: { initial: State }) {
  const [s, set] = useState<State>(() => normalize(initial));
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
    transfer?: boolean;
    library?: boolean;
    gear?: Equipment;
    addGear?: boolean;
    program?: Program;
    channel?: Channel;
    newProgram?: boolean;
    channelTools?: boolean;
    imports?: boolean;
    gearFile?: Awaited<ReturnType<typeof parse>>;
    parsed?: Awaited<ReturnType<typeof parse>>;
    radios?: Radio[];
    channels?: Channel[];
    message?: string;
  }>({});
  const kind = useRef<(typeof kinds)[number]>("Inventory");
  const [sequence, reset] = useState(0);
  const [scope, narrow] = useState("");
  const [gearVersion, refreshGear] = useState(0);
  const gearUpload = useRef(false);
  function chooseGear() {
    gearUpload.current = true;
    input.current?.click();
  }
  function choose(k: (typeof kinds)[number], target = "") {
    gearUpload.current = false;
    kind.current = k;
    requested.current = target;
    input.current?.click();
  }
  function open(data: typeof item) {
    reset((n) => n + 1);
    show(data);
    dialog.current?.showModal();
    dialog.current?.scrollTo(0, 0);
  }
  function close() {
    dialog.current?.close();
  }
  async function save(next: State) {
    try {
      next = normalize(next);
      await persist(next);
      narrow("");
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
        assignment(r),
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
    choose("Channels", program);
  }
  function startStep(i: number) {
    narrow("");
    guide(i);
    go([0, 0, 1, 2, 4][i] ?? 0);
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
      .filter(
        (c) =>
          (!scope || p.name === scope) && match(c.name, c.slot, c.rx, p.name),
      )
      .map((c) => ({ p, c })),
  );
  const r = item.radio,
    p = item.program,
    c = item.channel;
  const base = s.demo ? { ...empty, gear: s.gear, library: s.library } : s;
  const names = catalog.map((p) => p.name);
  const missing = catalog.filter((x) => !x.channels.length);
  const conflicts = s.radios.flatMap((r) => {
    const suggested = [...names]
      .sort((a, b) => b.length - a.length)
      .find((n) => r.id.toLowerCase().endsWith(" " + n.toLowerCase()));
    return suggested && r.program && suggested !== r.program
      ? [{ r, suggested }]
      : [];
  });
  const addProgram = (
    <button className="download" onClick={() => open({ newProgram: true })}>
      + Add program
    </button>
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
    <button className="primary" onClick={() => open({ imports: true })}>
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
                  {[
                    Signal,
                    Layers,
                    RadioTower,
                    BriefcaseBusiness,
                    Ellipsis,
                  ].map((Icon, i) => (
                    <button
                      key={i}
                      aria-current={i === tab ? "page" : undefined}
                      onClick={() => {
                        go(i);
                        narrow("");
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
                  const parsed = await parse(file);
                  if (
                    gearUpload.current ||
                    parsed.keys.some((k) => /^gear[ _-]?id$/.test(k))
                  )
                    open({ gearFile: parsed });
                  else open({ parsed });
                } catch (error) {
                  open({ message: String(error) });
                }
              }}
            />
            <main data-page={tabs[tab]} className={tab === 4 ? "more" : "wide"}>
              <aside>
                {tab === 3
                  ? "Local gear · " + (s.gear?.length || 0) + " records"
                  : (s.demo ? "Sample collection" : "Local collection") +
                    " · " +
                    s.radios.length +
                    " radios"}
              </aside>
              <div className="actions">
                <h1>
                  {
                    [
                      s.demo ? "Sample radios" : "My radios",
                      "Programs",
                      "Channels",
                      "Gear",
                      "More",
                    ][tab]
                  }
                </h1>
                {tab === 3 && (
                  <button
                    className="download"
                    onClick={() => open({ addGear: true })}
                  >
                    + Add gear
                  </button>
                )}
                {tab === 1 && addProgram}
                {tab === 2 && (
                  <button
                    className="download"
                    onClick={() => open({ channelTools: true })}
                  >
                    Manage{" "}
                    {missing.length > 0 && (
                      <span
                        className="dot"
                        aria-label={missing.length + " lists missing"}
                      >
                        {missing.length}
                      </span>
                    )}
                  </button>
                )}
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
                  {[CheckCircle2, Clock3, CircleHelp, NoneIcon, Factory].map(
                    (Icon, i) => (
                      <button
                        key={i}
                        aria-label={
                          labels[i] +
                          " · " +
                          s.radios.filter((r) => status(r, s) === labels[i])
                            .length
                        }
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
                        <small>
                          <span className="fullStatus">{labels[i]}</span>
                          <span className="shortStatus" aria-hidden="true">
                            {
                              ["Current", "Update", "Check", "None", "Factory"][
                                i
                              ]
                            }
                          </span>
                        </small>
                      </button>
                    ),
                  )}
                </section>
              )}
              {tab === 0 && (
                <p className="hint">
                  {filter
                    ? filter + " · Tap the count again to clear."
                    : "Tap a count to filter or a radio to edit."}
                </p>
              )}
              {tab === 1 &&
                conflicts.map(({ r, suggested }) => (
                  <button
                    key={r.id}
                    className="mismatch"
                    onClick={() => open({ radio: r })}
                  >
                    <span>
                      <b>Review {r.id}</b>
                      <small>
                        Assigned to {r.program}. The name suggests {suggested}.
                      </small>
                    </span>
                    <ChevronRight />
                  </button>
                ))}
              {tab !== 4 && (
                <label>
                  <Search />
                  <input
                    type="search"
                    placeholder={
                      [
                        "Search radios, models or programs",
                        "Search programs or radio IDs",
                        "Search channels, slots or frequencies",
                        "Search gear, location or radio ID",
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
                        <Picture radio={r} state={s} />
                      </figure>
                      <span className="info">
                        <b>{r.id}</b>
                        <small>
                          {r.model} · {r.service}
                        </small>
                        <small>
                          {r.factory
                            ? "Original programming"
                            : r.program || "No program"}
                        </small>
                        {!!r.gearIds?.length && (
                          <small>{gearSummary(r, s)}</small>
                        )}
                        {badge(r)}
                        {r.reviewed && <small>Details checked</small>}
                      </span>
                    </button>
                  ))}
                </article>
              )}
              {tab === 1 && (
                <Pages
                  key={"p" + q}
                  rows={programs.map((p) => {
                    const ids = s.radios
                      .filter((x) => x.program === p.name)
                      .map((x) => x.id);
                    return (
                      <button
                        className="row programCard"
                        key={p.name}
                        onClick={() => open({ program: p })}
                      >
                        <span>
                          <b>{p.name}</b>
                          <small>
                            {p.channels.length
                              ? p.channels.length +
                                (p.reference
                                  ? " reference channels"
                                  : " channels")
                              : "No channel list"}{" "}
                            · {ids.length}{" "}
                            {ids.length === 1 ? "radio" : "radios"}
                          </small>
                          {ids.length > 0 && (
                            <span className="units">
                              {ids.slice(0, 6).map((id) => (
                                <span key={id}>{id}</span>
                              ))}
                              {ids.length > 6 && <span>+{ids.length - 6}</span>}
                            </span>
                          )}
                        </span>
                        <ChevronRight />
                      </button>
                    );
                  })}
                />
              )}
              {tab === 2 && (
                <>
                  <div className="channelBar">
                    <select
                      className="scope"
                      aria-label="Filter by program"
                      value={scope}
                      onChange={(e) => narrow(e.target.value)}
                    >
                      <option value="">All programs</option>
                      {names.map((n) => (
                        <option key={n}>{n}</option>
                      ))}
                    </select>
                    <small>{channels.length} channels · View only</small>
                  </div>
                  {!channels.length && !q && (
                    <button className="download" onClick={() => attach(scope)}>
                      Import channels
                    </button>
                  )}
                  <Pages
                    key={"c" + q + scope}
                    rows={channels.map(({ p, c }) => channel(p, c))}
                  />
                </>
              )}
              {tab < 3 && ![radios, programs, channels][tab].length && (
                <p>
                  {q || filter
                    ? "No matches. Clear filters or search again."
                    : [
                        "Add a radio to get started.",
                        "Add a program or assign one in Radios.",
                        "Import a channel file to view memories.",
                      ][tab]}
                </p>
              )}
              {tab === 3 && (
                <>
                  <GearTools choose={chooseGear} state={s} />
                  <GearList
                    key={gearVersion}
                    state={s}
                    edit={(gear) => open({ gear })}
                    query={q}
                  />
                </>
              )}
              {tab === 4 && (
                <>
                  <button
                    className="row transferRow"
                    onClick={() => open({ transfer: true })}
                  >
                    <span>
                      Transfer between devices
                      <small>Encrypted backup and restore</small>
                    </span>
                    <ChevronRight />
                  </button>
                  <button
                    className="row libRow"
                    onClick={() => open({ library: true })}
                  >
                    <span>
                      Radio Image Library
                      <small>
                        {images(s).length} images · Assign to multiple radios
                      </small>
                    </span>
                    <ChevronRight />
                  </button>
                  <details className="fold importFold">
                    <summary>Import files &amp; templates</summary>
                    <Imports choose={choose} chooseGear={chooseGear} />
                  </details>
                  <details className="fold">
                    <summary>Export inventory CSV</summary>
                    <p>
                      Radio details and assignments only. CSV is unencrypted.
                      Use Gear to export equipment. Use Transfer for photos,
                      channel lists and confirmations.
                    </p>
                    <DownloadCSV radios={s.radios} />
                  </details>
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
                  <Device />
                  <h2>About this preview</h2>
                  <p>
                    Data stays here unless you export it. Clearing site data
                    removes local records and undo copies. Keep your source
                    files. Current means you marked the assigned program as
                    installed. Radiofolio cannot read or program hardware.
                  </p>
                </>
              )}
            </main>
            <dialog ref={dialog} onClose={() => show({})}>
              <button className="close" aria-label="Close" onClick={close}>
                <X />
              </button>
              {item.terms && <Terms />}
              <div key={sequence}>
                {item.channelTools && (
                  <>
                    <h2>Manage channels</h2>
                    <div className="chips">
                      {addProgram}
                      <button className="primary" onClick={() => attach(scope)}>
                        Import channels
                      </button>
                    </div>
                    <p>
                      Channel settings are view only here. To change them,
                      import a revised list.
                    </p>
                    {missing.length > 0 && (
                      <>
                        <h3>Programs missing channel lists</h3>
                        {missing.map((p) =>
                          row(
                            p.name,
                            "Import channels",
                            () => attach(p.name),
                            p.name,
                          ),
                        )}
                      </>
                    )}
                  </>
                )}
                {(item.gear || item.addGear) && (
                  <GearEditor
                    original={item.gear}
                    state={s}
                    save={save}
                    close={close}
                  />
                )}
                {item.library && (
                  <ImageLibrary state={s} save={save} close={close} />
                )}
                {item.transfer && (
                  <Transfer
                    state={s}
                    dark={dark}
                    done={(x) => {
                      set(normalize(x.state));
                      theme(x.dark);
                      try {
                        localStorage.theme = x.dark ? "dark" : "light";
                      } catch {}
                      search("");
                      select("");
                      narrow("");
                      open({
                        message:
                          "Collection restored. Open Radios to review, or choose Transfer between devices to undo.",
                      });
                    }}
                  />
                )}
                {item.imports && (
                  <Imports choose={choose} chooseGear={chooseGear} />
                )}
                {item.gearFile && (
                  <GearReview
                    state={s}
                    file={item.gearFile}
                    close={close}
                    save={async (next) => {
                      await save(next);
                      refreshGear((v) => v + 1);
                      go(3);
                    }}
                  />
                )}
                {item.parsed && (
                  <Review
                    kind={kind.current}
                    state={s}
                    names={names}
                    initial={requested.current}
                    file={item.parsed}
                    save={save}
                    close={close}
                  />
                )}
                {item.message && <p role="alert">{item.message}</p>}
                {item.newProgram && (
                  <NewProgram
                    demo={s.demo}
                    names={s.demo ? [] : names}
                    close={close}
                    save={(x) =>
                      save({ ...base, programs: [...base.programs, x] })
                    }
                  />
                )}
                {(item.edit || r) && (
                  <Editor
                    original={r}
                    cancel={close}
                    state={s}
                    commit={(radio) =>
                      r
                        ? change(r, radio)
                        : save({ ...base, radios: [...base.radios, radio] })
                    }
                  />
                )}
                {p && !c && (
                  <ProgramView
                    p={p}
                    radios={s.radios.filter((x) => x.program === p.name)}
                    edit={(radio) => open({ radio })}
                    attach={() => attach(p.name)}
                    show={(channel) => open({ program: p, channel })}
                  />
                )}
                {p && c && (
                  <>
                    <aside>
                      {p.name} ·{" "}
                      {p.reference ? "Reference only" : "Channel details"}
                    </aside>
                    <h2>
                      {c.slot} · {c.name}
                    </h2>
                    <p>
                      View only in Radiofolio. This label says nothing about
                      transmit permission or the radio’s settings.
                    </p>
                    <p>
                      Assigned radios ·{" "}
                      {s.radios
                        .filter((r) => r.program === p.name)
                        .map((r) => r.id)
                        .join(", ") || "None"}
                    </p>
                    <dl>
                      {Object.entries(c.fields)
                        .filter(([, v]) => v)
                        .map(([k, v]) => (
                          <div key={k}>
                            <dt>{k}</dt>
                            <dd>{v}</dd>
                          </div>
                        ))}
                    </dl>
                    <button
                      className="download"
                      onClick={() => open({ program: p })}
                    >
                      View program
                    </button>
                  </>
                )}
              </div>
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
