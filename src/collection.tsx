import { saveFile } from "./device";
import { assignment, factoryLabel } from "./data";
import { useState } from "react";
import { Radio, State, extras, standard, status, version } from "./data";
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
    ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
    if (file.type === "image/jpeg") return canvas.toDataURL("image/jpeg", 0.84);

    // Ignore faint edge noise when finding bounds. Retain soft edges with a small inset.
    const { width, height } = canvas;
    const pixels = ctx.getImageData(0, 0, width, height);
    let left = width, right = -1, top = height, bottom = -1;
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        if (pixels.data[4 * (y * width + x) + 3] < 10) continue;
        left = Math.min(left, x);
        right = Math.max(right, x);
        top = Math.min(top, y);
        bottom = Math.max(bottom, y);
      }
    }
    if (right < 0) return canvas.toDataURL("image/png");
    left = Math.max(0, left - 3);
    top = Math.max(0, top - 3);
    right = Math.min(width - 1, right + 3);
    bottom = Math.min(height - 1, bottom + 3);
    if (left || top || right < width - 1 || bottom < height - 1) {
      canvas.width = right - left + 1;
      canvas.height = bottom - top + 1;
      ctx.putImageData(pixels, -left, -top);
    }
    return canvas.toDataURL("image/png");
  } finally {
    image.close();
  }
}
export function Editor({
  cancel,
  original,
  state,
  commit,
}: {
  cancel: () => void;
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
            installed: r.installed,
          });
      }}
    >
      <h2>{original?.id || "Add radio"}</h2>
      {state.demo && (
        <p>
          {original
            ? "Editing a sample. Importing your inventory will replace all samples."
            : "Saving your first radio replaces the sample collection."}
        </p>
      )}
      <div className="pair">
        <label>
          Device ID *
          <input
            required
            value={r.id}
            onChange={(e) => set({ ...r, id: e.target.value })}
          />
        </label>
        <label>
          Model *
          <input
            required
            value={r.model}
            onChange={(e) => set({ ...r, model: e.target.value })}
          />
        </label>
      </div>
      <div className="pair">
        <label>
          Service
          <input
            list="services"
            value={r.service}
            onChange={(e) => set({ ...r, service: e.target.value })}
          />
          <datalist id="services">
            {["GMRS", "FRS", "Amateur", "MURS", "Other"].map((n) => (
              <option key={n}>{n}</option>
            ))}
          </datalist>
        </label>
        <label>
          Assigned program
          <select
            value={assignment(r)}
            onChange={(e) => {
              const factory = e.target.value === factoryLabel;
              const program = factory ? "" : e.target.value;
              set({
                ...r,
                factory,
                program,
                installed:
                  program && original?.program === program
                    ? original.installed
                    : "",
              });
            }}
          >
            <option value="">Unassigned</option>
            <option>{factoryLabel}</option>
            {Array.from(
              new Set([
                ...standard,
                ...state.programs.map((p) => p.name),
                ...state.radios.map((x) => x.program),
              ]),
            )
              .filter((n) => n && n !== factoryLabel)
              .map((n) => (
                <option key={n}>{n}</option>
              ))}
          </select>
        </label>
      </div>
      {r.program &&
        Array.from(new Set([...state.programs.map((p) => p.name), ...state.radios.map((x) => x.program)])).filter(Boolean).map(name => ({ name }))
          .filter(
            (p) =>
              p.name !== r.program &&
              r.id.toLowerCase().endsWith(" " + p.name.toLowerCase()),
          )
          .map((p) => (
            <button
              type="button"
              key={p.name}
              className="download"
              onClick={() => set({ ...r, program: p.name, installed: "" })}
            >
              Use {p.name} from device name
            </button>
          ))}
      <div className="notice">
        <b>Programming status</b>
        {r.factory ? (
          <small>
            Records that this radio uses its original factory programming.
            Saving does not reset or change the radio.
          </small>
        ) : r.program ? (
          <>
            <select
              aria-label="Programming status"
              value={status(r, state)}
              onChange={(e) =>
                set({
                  ...r,
                  installed:
                    e.target.value === "Current"
                      ? version(r.program, state)
                      : e.target.value === "Update required"
                        ? "outdated"
                        : "",
                })
              }
            >
              <option value="Needs check">Needs check</option>
              <option value="Current">Current</option>
              <option value="Update required">Update required</option>
            </select>
            <small>
              {status(r, state) === "Current"
                ? "You confirm this radio has the intended program installed."
                : status(r, state) === "Update required"
                  ? "The saved list changed or you flagged this radio. Check the device before marking it current."
                  : "Choose Current if you know this radio has the intended program installed."}{" "}
              This is your report. Radiofolio cannot check the hardware.
            </small>
          </>
        ) : (
          <small>
            No program recorded. Choose Factory settings for a radio still using
            its original programming.
          </small>
        )}
      </div>
      <details>
        <summary>Photo</summary>{" "}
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
            : error || "Saved locally. PNG and WebP keep transparent backgrounds."}
        </small>
      </details>
      <details>
        <summary>Equipment details and notes</summary>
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
      </details>
      <label className="check">
        <input
          type="checkbox"
          checked={!!r.reviewed}
          onChange={(e) => set({ ...r, reviewed: e.target.checked })}
        />
        I checked the radio details
      </label>
      <small>This checks the inventory record only.</small>
      {duplicate && <p role="alert">Choose a unique device ID.</p>}
      <footer>
        <button type="button" onClick={cancel}>
          Cancel
        </button>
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
          assignment(r),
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
    void saveFile(
      new Blob(
        ["\uFEFF", Papa.unparse({ fields, data }, { escapeFormulae: true })],
        { type: "text/csv;charset=utf-8" },
      ),
      radios ? "Radiofolio_Inventory.csv" : "Radiofolio_Template.csv",
    );
  }
  return (
    <button className="download" onClick={download}>
      <Download />
      {radios ? "Export inventory CSV" : "Download sample CSV"}
    </button>
  );
}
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
        Records and photos stay in this browser unless you export or share them.
        Keep backups private. CSV exports are unencrypted. Anyone with access to
        this browser profile may see them. Clearing site data or losing the
        device can erase them. Keep your own copies.
      </p>
      <p>
        The app is provided as is. Accuracy and uninterrupted availability are
        not guaranteed.
      </p>
    </>
  );
}
export function Welcome({ finish }: { finish: () => void }) {
  const [ok, check] = useState(false);
  return (
    <div className="veil">
      <div
        className="sheet"
        role="dialog"
        aria-modal="true"
        aria-label="Terms of service"
      >
        <strong>
          <RadioTower />
          Radiofolio
        </strong>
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
            finish();
          }}
        >
          Accept and continue
        </button>
      </div>
    </div>
  );
}
