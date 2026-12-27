import { useState } from "react";
import { Radio, State, extras } from "./data";
import { Gear } from "./gear";
import Papa from "papaparse";
import { Camera, Download, RadioTower } from "lucide-react";

export function Picture({ radio: r }: { radio: Radio }) {
  return r.photo ? (
    <img className="photo" src={r.photo} alt={r.id} />
  ) : (
    <Gear color={r.color} mobile={r.model.includes("50V2")} />
  );
}
async function photo(file: File) {
  if (file.size > 15000000 || !/^image\/(jpeg|png|webp)$/.test(file.type))
    throw Error();
  const image = await createImageBitmap(file);
  try {
    const canvas = document.createElement("canvas");
    const scale = Math.min(1, 960 / Math.max(image.width, image.height));
    canvas.width = Math.max(1, Math.round(image.width * scale));
    canvas.height = Math.max(1, Math.round(image.height * scale));
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = "white";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL("image/jpeg", 0.84);
  } finally {
    image.close();
  }
}
export function Editor({
  original,
  state,
  commit,
}: {
  original?: Radio;
  state: State;
  commit: (r: Radio) => void;
}) {
  const [r, set] = useState<Radio>(
    original || {
      id: "",
      model: "",
      program: "",
      installed: "",
      service: "",
      color: "#849693",
    },
  );
  const [error, warn] = useState(""),
    [loading, busy] = useState(false);
  const duplicate = state.radios.some(
    (x) => x !== original && x.id.toLowerCase() === r.id.trim().toLowerCase(),
  );
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (!duplicate && !loading && r.id.trim() && r.model.trim())
          commit({
            ...r,
            id: r.id.trim(),
            model: r.model.trim(),
            program: r.program.trim(),
            installed:
              r.program.trim() === original?.program ? r.installed : "",
          });
      }}
    >
      <h2>{original ? "Edit radio" : "Add radio"}</h2>
      {state.demo && (
        <p>
          {original
            ? "Editing a sample. Importing your inventory will replace all samples."
            : "Saving your first radio replaces the sample collection."}
        </p>
      )}
      <figure>
        <Picture radio={r} />
      </figure>
      <label className="picker">
        <Camera />
        {r.photo ? "Replace photo" : "Choose photo"}
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp"
          disabled={loading}
          onChange={async (e) => {
            const file = e.target.files?.[0];
            e.target.value = "";
            if (!file) return;
            busy(true);
            warn("");
            try {
              const data = await photo(file);
              set((prev) => ({ ...prev, photo: data }));
            } catch {
              warn("Choose a readable JPG, PNG or WebP up to 15 MB.");
            } finally {
              busy(false);
            }
          }}
        />
      </label>
      {r.photo && (
        <button type="button" onClick={() => set({ ...r, photo: undefined })}>
          Remove photo
        </button>
      )}
      <small>
        {loading
          ? "Preparing photo…"
          : error || "Saved locally with this radio."}
      </small>
      {(["id", "model", "service", "program"] as const).map((key, i) => (
        <label key={key}>
          {["Device ID *", "Model *", "Service", "Program"][i]}
          <input
            required={i < 2}
            list={i === 3 ? "programNames" : undefined}
            value={r[key]}
            onChange={(e) => set({ ...r, [key]: e.target.value })}
          />
        </label>
      ))}
      <datalist id="programNames">
        {state.programs.map((p) => (
          <option key={p.name}>{p.name}</option>
        ))}
      </datalist>
      {extras.map((k) => {
        const props = {
          value: r.details?.[k] || "",
          onChange: (
            e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
          ) => set({ ...r, details: { ...r.details, [k]: e.target.value } }),
        };
        return (
          <label key={k}>
            {k.replaceAll("_", " ")}
            {k === "Notes" || k === "Programming_Evidence" ? (
              <textarea {...props} />
            ) : (
              <input {...props} />
            )}
          </label>
        );
      })}
      {duplicate && <p role="alert">Choose a unique device ID.</p>}
      <footer>
        <button
          className="primary"
          disabled={loading || duplicate || !r.id.trim() || !r.model.trim()}
        >
          Save radio
        </button>
      </footer>
    </form>
  );
}
export function DownloadCSV({ radios }: { radios?: Radio[] }) {
  function download() {
    const fields = ["Device_ID", "Model", "Service", "Program", ...extras];
    const data = radios
      ? radios.map((r) => [
          r.id,
          r.model,
          r.service,
          r.program,
          ...extras.map((k) => r.details?.[k] || ""),
        ])
      : [
          [
            "Example-01",
            "Handheld",
            "GMRS",
            "Field",
            ...extras.map((k) =>
              k === "Notes" ? "Replace this example row." : "",
            ),
          ],
        ];
    const url = URL.createObjectURL(
      new Blob(
        ["\uFEFF", Papa.unparse({ fields, data }, { escapeFormulae: true })],
        { type: "text/csv;charset=utf-8" },
      ),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = radios
      ? "Radiofolio_Inventory.csv"
      : "Radiofolio_Template.csv";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
  }
  return (
    <button className="download" onClick={download}>
      <Download />
      {radios ? "Export inventory CSV" : "Download sample CSV"}
    </button>
  );
}
const steps = [
  [
    "Your collection",
    "The sample radios are fictional. On Radios, choose Add radio or Import to start your own collection. Review the change before saving.",
  ],
  [
    "Edit a radio",
    "Open a radio and choose Edit radio to change details or replace its photo. Save to keep changes in this browser.",
  ],
  [
    "Check programming status",
    "Import a channel file under the assigned program name. After programming the device yourself, open the radio and choose Mark current. Replacing the program flags previously confirmed radios.",
  ],
  [
    "Find a channel",
    "Search Channels by name, memory or frequency. Open a result to see assigned radios and read-only settings.",
  ],
  [
    "Bring your own inventory",
    "In More, download the sample CSV and replace its example row. Keep your originals. CSV exports omit photos, channel lists and current confirmations.",
  ],
];
export const termsKey = "radiofolio-terms-v1";
export function Terms() {
  return (
    <>
      <aside>Radiofolio · Version 1</aside>
      <h2>Terms of service</h2>
      <p>
        Use Radiofolio for personal inventory and reference. Only add files and
        photos you have permission to use.
      </p>
      <p>
        Radiofolio cannot read, program or verify a radio. Status depends on
        your records. You are responsible for checking settings, permissions and
        applicable rules before use. Do not rely on the app for emergency
        communications.
      </p>
      <p>
        Records and compressed photos stay in this browser on this device.
        Anyone with access to this browser profile may see them. Clearing site
        data or losing the device can erase them. Keep your own copies.
      </p>
      <p>
        The app is provided as is. Accuracy and uninterrupted availability are
        not guaranteed.
      </p>
    </>
  );
}
export function Welcome({
  accepted,
  finish,
}: {
  accepted: boolean;
  finish: () => void;
}) {
  const [step, next] = useState(accepted ? 0 : -1),
    [ok, check] = useState(false);
  return (
    <div className="veil">
      <div
        className="sheet"
        role="dialog"
        aria-modal="true"
        aria-label={step < 0 ? "Terms of service" : "Radiofolio tour"}
      >
        <strong>
          <RadioTower />
          Radiofolio
        </strong>
        {step < 0 ? (
          <>
            <Terms />
            <label>
              <input
                type="checkbox"
                checked={ok}
                onChange={(e) => check(e.target.checked)}
              />
              I agree to the terms of service.
            </label>
            <button
              className="primary"
              disabled={!ok}
              onClick={() => {
                localStorage.setItem(termsKey, new Date().toISOString());
                next(0);
              }}
            >
              Accept and continue
            </button>
          </>
        ) : (
          <>
            <aside>
              Quick tour · {step + 1} of {steps.length}
            </aside>
            <h2>{steps[step][0]}</h2>
            <p>{steps[step][1]}</p>
            <progress max={steps.length} value={step + 1} />
            <div className="actions">
              <button onClick={finish}>Skip tour</button>
              {step > 0 && <button onClick={() => next(step - 1)}>Back</button>}
              <button
                className="primary"
                onClick={() =>
                  step === steps.length - 1 ? finish() : next(step + 1)
                }
              >
                {step === steps.length - 1 ? "Finish" : "Next"}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
