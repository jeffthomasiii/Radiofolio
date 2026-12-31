import { owners, conditions, quantityPattern } from "./data";
import { categories } from "./data";
import { miniImages } from "./library";
import { saveFile } from "./device";
import { useEffect, useState } from "react";
import { State } from "./data";
import { Snapshot, exchange, recoveryAvailable } from "./storage";

const encoder = new TextEncoder();
const magic = encoder.encode("RFOLIO01");
const limit = 100 * 1024 * 1024;
async function keyFor(password: string, salt: Uint8Array<ArrayBuffer>) {
  const material = await crypto.subtle.importKey(
    "raw",
    encoder.encode(password),
    "PBKDF2",
    false,
    ["deriveKey"],
  );
  return crypto.subtle.deriveKey(
    { name: "PBKDF2", salt, iterations: 600000, hash: "SHA-256" },
    material,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"],
  );
}
async function seal(data: Snapshot, password: string) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const bytes = encoder.encode(JSON.stringify(data));
  if (bytes.length + 52 > limit) throw Error("Backup exceeds 100 MB.");
  const ciphertext = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv, additionalData: magic },
    await keyFor(password, salt),
    bytes,
  );
  return new File(
    [magic, salt, iv, ciphertext],
    "Radiofolio-" + data.created.replace(/[:.]/g, "-") + ".radiofolio",
    { type: "application/octet-stream" },
  );
}
function valid(x: Snapshot) {
  const text = (v: unknown) => typeof v === "string";
  const obj = (v: unknown) => !!v && typeof v === "object" && !Array.isArray(v);
  const strings = (v: unknown) =>
    obj(v) && Object.values(v as object).every(text);
  const s = x?.state;
  const ids = new Set(miniImages.map((i) => i.id));
  if (s?.library !== undefined) {
    if (!Array.isArray(s.library)) return false;
    for (const i of s.library) {
      if (
        !i ||
        !text(i.id) ||
        !i.id ||
        ids.has(i.id) ||
        !text(i.name) ||
        !i.name.trim() ||
        !text(i.src) ||
        !/^data:image\/(jpeg|png);base64,/.test(i.src)
      )
        return false;
      ids.add(i.id);
    }
  }
  const codes = new Set<string>();
  const gearIds = new Set<string>();
  if (s?.gear !== undefined) {
    if (!Array.isArray(s.gear)) return false;
    for (const g of s.gear) {
      if (
        !g ||
        !text(g.id) ||
        !g.id ||
        gearIds.has(g.id) ||
        !text(g.name) ||
        !g.name.trim() ||
        !categories.includes(g.category) ||
        !text(g.notes) ||
        [
          g.code,
          g.location,
          g.evidence,
          g.sourceStatus,
          g.ownership,
          g.quantity,
          g.condition,
        ].some((v) => v !== undefined && !text(v)) ||
        (g.code !== undefined && !g.code.trim()) ||
        codes.has((g.code || g.id).trim().toLowerCase()) ||
        (g.ownership !== undefined && !owners.includes(g.ownership)) ||
        (g.condition !== undefined && !conditions.includes(g.condition)) ||
        (g.quantity !== undefined && !quantityPattern.test(g.quantity)) ||
        (g.photo !== undefined &&
          (!text(g.photo) || !/^data:image\/(jpeg|png);base64,/.test(g.photo)))
      )
        return false;
      codes.add((g.code || g.id).trim().toLowerCase());
      gearIds.add(g.id);
    }
  }
  return (
    (x?.format === 1 || x?.format === 2 || x?.format === 3) &&
    text(x.created) &&
    Number.isFinite(Date.parse(x.created)) &&
    typeof x.dark === "boolean" &&
    typeof s?.demo === "boolean" &&
    Array.isArray(s.radios) &&
    Array.isArray(s.programs) &&
    s.radios.every(
      (r) =>
        obj(r) &&
        [r.id, r.model, r.program, r.service, r.installed, r.color].every(
          text,
        ) &&
        (r.personalId === undefined || ids.has(r.personalId)) &&
        (r.gearIds === undefined ||
          (Array.isArray(r.gearIds) &&
            new Set(r.gearIds).size === r.gearIds.length &&
            r.gearIds.every((id) => gearIds.has(id)))) &&
        (r.imageId === undefined || ids.has(r.imageId)) &&
        (r.usePersonal === undefined || typeof r.usePersonal === "boolean") &&
        (!r.photo ||
          (text(r.photo) && /^data:image\/(jpeg|png);base64,/.test(r.photo))) &&
        (!r.details || strings(r.details)) &&
        (!r.factory || !r.program),
    ) &&
    s.programs.every(
      (p) =>
        obj(p) &&
        text(p.name) &&
        text(p.revision) &&
        (p.description === undefined || text(p.description)) &&
        Array.isArray(p.channels) &&
        p.channels.every(
          (c) =>
            obj(c) && [c.name, c.rx, c.slot].every(text) && strings(c.fields),
        ),
    )
  );
}
async function unseal(file: File, password: string) {
  if (file.size < 52 || file.size > limit) throw Error();
  const bytes = new Uint8Array(await file.arrayBuffer());
  if (!magic.every((v, i) => bytes[i] === v)) throw Error();
  const data = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv: bytes.slice(24, 36), additionalData: magic },
    await keyFor(password, bytes.slice(8, 24)),
    bytes.subarray(36),
  );
  const x = JSON.parse(new TextDecoder().decode(data));
  if (!valid(x)) throw Error();
  return x as Snapshot;
}
function summary(s: State) {
  return [
    s.radios.length + " radios",
    (s.gear?.length || 0) + " gear items",
    s.radios.filter((r) => r.photo || r.personalId).length +
      (s.radios.filter((r) => r.photo || r.personalId).length === 1
        ? " photo"
        : " photos"),
    (s.library?.length || 0) + " custom images",
    s.radios.filter((r) => r.imageId).length + " image assignments",
    s.programs.length + " program records",
    s.programs.reduce((n, p) => n + p.channels.length, 0) + " channels",
  ].join(" · ");
}
export function Transfer({
  state,
  dark,
  done,
}: {
  state: State;
  dark: boolean;
  done: (s: Snapshot) => void;
}) {
  const [mode, set] = useState(""),
    [password, pw] = useState(""),
    [repeat, confirm] = useState("");
  const [file, pick] = useState<File>(),
    [preview, review] = useState<Snapshot>(),
    [ready, output] = useState<File>();
  const [busy, wait] = useState(false),
    [message, report] = useState(""),
    [undo, available] = useState(false);
  useEffect(() => {
    recoveryAvailable()
      .then(available)
      .catch(() => available(false));
  }, []);
  function reset(next = "") {
    set(next);
    pw("");
    confirm("");
    pick(undefined);
    review(undefined);
    output(undefined);
    report("");
  }
  const snapshot = (): Snapshot => ({
    format:
      state.gear?.length || state.radios.some((r) => r.personalId)
        ? 3
        : state.library?.length || state.radios.some((r) => r.imageId)
          ? 2
          : 1,
    state,
    dark,
    created: new Date().toISOString(),
  });
  async function process() {
    wait(true);
    report("");
    try {
      if (mode === "export") {
        output(await seal(snapshot(), password));
        pw("");
        confirm("");
      } else if (mode === "import" && !preview) {
        review(await unseal(file!, password));
        pw("");
      } else {
        const result = await exchange(snapshot(), preview);
        done(result);
      }
    } catch {
      report(
        mode === "import" && !preview
          ? "Cannot open this backup. Check the password and select an intact Radiofolio file up to 100 MB. Nothing changed."
          : "Operation failed. Check available storage and file size.",
      );
    } finally {
      wait(false);
    }
  }
  function download() {
    void saveFile(ready!, ready!.name);
  }
  const exporting = mode === "export";
  return (
    <>
      <h2>Transfer between devices</h2>
      <p>
        Manual transfer · Save an encrypted backup in a private folder such as
        Google Drive. On your other device, open More → Transfer between devices
        and restore the latest file. Avoid public links.
      </p>
      <small>
        Use 0.5.0 or newer to restore gear and reusable radio photos. Backups
        include gear, links, the image library, photos, radio details, program
        assignments, confirmations, channel lists and theme. Changes do not sync
        automatically. The working collection and recovery copy stay in this
        browser.
      </small>
      {!mode ? (
        <div className="actions">
          <button className="primary" onClick={() => reset("export")}>
            Create backup
          </button>
          <button className="download" onClick={() => reset("import")}>
            Restore backup
          </button>
          {undo && (
            <button onClick={() => reset("undo")}>Undo last restore</button>
          )}
        </div>
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!busy && !ready) process();
          }}
        >
          <h3>On this device</h3>
          <small>{summary(state)}</small>
          {ready ? (
            <>
              <p>Your encrypted file is ready. Save the password separately.</p>
              <button type="button" className="primary" onClick={download}>
                Download backup
              </button>
              {navigator.canShare?.({ files: [ready] }) && (
                <button
                  type="button"
                  onClick={() =>
                    navigator
                      .share({ files: [ready] })
                      .catch(() =>
                        report(
                          "Sharing did not complete. Download the backup instead.",
                        ),
                      )
                  }
                >
                  Share encrypted file
                </button>
              )}
            </>
          ) : preview || mode === "undo" ? (
            <>
              {preview && (
                <>
                  <h3>Backup · {new Date(preview.created).toLocaleString()}</h3>
                  <small>{summary(preview.state)}</small>
                  {preview.state.demo && <p>Sample collection</p>}
                </>
              )}
              <p role="alert">
                This replaces the entire collection on this device{" "}
                {preview ? "with the backup" : "with the previous local copy"}.
                Changes are not merged. One previous copy is kept locally for
                undo.
              </p>
              <label className="check">
                <input type="checkbox" required />
                Replace this device’s collection
              </label>
            </>
          ) : (
            <>
              {!exporting && (
                <label>
                  Backup file (.radiofolio)
                  <input
                    required
                    disabled={busy}
                    type="file"
                    onChange={(e) => pick(e.target.files?.[0])}
                  />
                </label>
              )}
              {exporting && (
                <p>
                  Choose a unique password of at least 12 characters. Radiofolio
                  cannot recover it. Maximum backup size is 100 MB.
                </p>
              )}
              <label>
                Backup password
                <input
                  required
                  disabled={busy}
                  autoComplete={exporting ? "new-password" : "current-password"}
                  type="password"
                  value={password}
                  onChange={(e) => pw(e.target.value)}
                />
              </label>
              {exporting && (
                <label>
                  Repeat password
                  <input
                    required
                    disabled={busy}
                    type="password"
                    autoComplete="new-password"
                    value={repeat}
                    onChange={(e) => confirm(e.target.value)}
                  />
                </label>
              )}
              {exporting && repeat && repeat !== password && (
                <small>Passwords do not match.</small>
              )}
            </>
          )}
          {message && <p role="alert">{message}</p>}
          <footer>
            <button type="button" disabled={busy} onClick={() => reset()}>
              {ready ? "Done" : "Cancel"}
            </button>
            {!ready && (
              <button
                className="primary"
                disabled={
                  busy ||
                  (exporting &&
                    (password.trim().length < 12 || password !== repeat))
                }
              >
                {busy
                  ? "Working…"
                  : exporting
                    ? "Encrypt backup"
                    : preview
                      ? "Restore collection"
                      : mode === "undo"
                        ? "Confirm undo"
                        : "Preview backup"}
              </button>
            )}
          </footer>
        </form>
      )}
    </>
  );
}
