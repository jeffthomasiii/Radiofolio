import {Device} from "./device";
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
const tabs = ["Radios", "Programs", "Channels", "More"];
const labels = [
  "Current",
  "Update required",
  "Needs check",
  "Unassigned",
  factoryLabel,
];
function App({ initial }: { initial: State }) {
  const [s, set] = useState(() => normalize(initial));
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
    program?: Program;
    channel?: Channel;
    newProgram?: boolean;
    imports?: boolean;
    parsed?: Awaited<ReturnType<typeof parse>>;
    radios?: Radio[];
    channels?: Channel[];
    message?: string;
  }>({});
  const kind = useRef<(typeof kinds)[number]>("Inventory");
  const [sequence, reset] = useState(0);
  const [scope, narrow] = useState("");
  function choose(k: (typeof kinds)[number], target = "") {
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
      .filter(
        (c) =>
          (!scope || p.name === scope) && match(c.name, c.slot, c.rx, p.name),
      )
      .map((c) => ({ p, c })),
  );
  const r = item.radio,
    p = item.program,
    c = item.channel;
  const base = s.demo ? empty : s;
  const names = catalog.map((p) => p.name);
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
                  {[Signal, Layers, RadioTower, Ellipsis].map((Icon, i) => (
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
                  open({ parsed: await parse(file) });
                } catch (error) {
                  open({ message: String(error) });
                }
              }}
            />
            <main className={tab === 3 ? "more" : "wide"}>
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
                {(tab === 1 || tab === 2) && (
                  <div className="chips">
                    {addProgram}
                    <button
                      className="primary"
                      onClick={() =>
                        choose(tab === 1 ? "Programs" : "Channels", scope)
                      }
                    >
                      Import {tab === 1 ? "programs" : "channels"}
                    </button>
                  </div>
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
                    ),
                  )}
                </section>
              )}
              {tab === 0 && (
                <p className="hint">
                  Program installation · Open a radio to confirm its program or
                  flag an update. Status is self-reported.
                </p>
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
                        <small>
                          {r.factory
                            ? "Original programming"
                            : r.program || "No program"}
                        </small>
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
                    return row(
                      p.name,
                      (p.channels.length
                        ? p.channels.length +
                          (p.reference ? " reference channels" : " channels")
                        : "No channel list") +
                        " · " +
                        (ids.length
                          ? ids.slice(0, 4).join(", ") +
                            (ids.length > 4 ? " +" + (ids.length - 4) : "")
                          : "No radios"),
                      () => open({ program: p }),
                      p.name,
                    );
                  })}
                />
              )}
              {tab === 2 && (
                <>
                  <div className="actions">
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
                    <small>
                      {channels.length} channels · View only in Radiofolio
                    </small>
                  </div>
                  {catalog.some((p) => !p.channels.length) && (
                    <details open={!s.programs.some((p) => p.channels.length)}>
                      <summary>Programs missing channel lists</summary>
                      <div className="chips">
                        {catalog
                          .filter((p) => !p.channels.length)
                          .map((p) => (
                            <button onClick={() => attach(p.name)} key={p.name}>
                              Import for {p.name}
                            </button>
                          ))}
                      </div>
                    </details>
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
                  <div className="panel">
                    <h2>Transfer between devices</h2>
                    <p>
                      Move all records and photos with an encrypted file. Manual
                      transfer keeps you in control of where it is saved.
                    </p>
                    <button
                      className="primary"
                      onClick={() => open({ transfer: true })}
                    >
                      Transfer between devices
                    </button>
                  </div>
                  <Imports choose={choose} />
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
                  <Device/><h2>About this preview</h2>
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
                {item.transfer && (
                  <Transfer
                    state={s}
                    dark={dark}
                    done={(x) => {
                      set(x.state);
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
                {item.imports && <Imports choose={choose} />}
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
