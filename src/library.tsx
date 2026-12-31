import { useState, useRef } from "react";
import { Camera, ChevronLeft, Plus } from "lucide-react";
import { ModelImage, State } from "./data";
import { photo } from "./photo";
import grey from "./mini/grey.webp";
import quartz from "./mini/quartz.webp";
import amber from "./mini/amber.webp";

export const miniImages: ModelImage[] = [
  { id: "mini-grey", name: "UV-5G Mini · Grey", src: grey },
  { id: "mini-quartz", name: "UV-5G Mini · Quartz", src: quartz },
  { id: "mini-amber", name: "UV-5G Mini · Amber", src: amber },
];
export function images(s: State) {
  return s.library?.length ? [...miniImages, ...s.library] : miniImages;
}
type Props = {
  state: State;
  save: (s: State) => Promise<void>;
  close: () => void;
};
export function ImageLibrary({ state, save, close }: Props) {
  const [image, edit] = useState<ModelImage>();
  const [selected, pick] = useState<string[]>([]);
  const [query, search] = useState("");
  const [loading, busy] = useState(false);
  const [error, warn] = useState("");
  const [removing, confirm] = useState(false);
  const panel = useRef<HTMLDivElement>(null);
  const library = state.library || [];
  const all = images(state);
  const used = (i: ModelImage) =>
    state.radios.filter((r) => r.imageId === i.id);
  function open(i?: ModelImage) {
    edit(i);
    pick(i ? used(i).map((r) => r.id) : []);
    confirm(false);
    search("");
    warn("");
    panel.current?.closest("dialog")?.scrollTo(0, 0);
  }
  const custom = image && !miniImages.some((i) => i.id === image.id);
  const existing = library.some((i) => i.id === image?.id);
  const duplicate =
    image &&
    all.some(
      (i) =>
        i.id !== image.id &&
        i.name.toLowerCase() === image.name.trim().toLowerCase(),
    );
  const filtered = state.radios.filter((r) =>
    (r.id + " " + r.model).toLowerCase().includes(query.trim().toLowerCase()),
  );
  function apply(remove = false) {
    if (!image || loading) return;
    const updated = { ...image, name: image.name.trim() };
    const next = !custom
      ? library
      : remove
        ? library.filter((i) => i.id !== updated.id)
        : existing
          ? library.map((i) => (i.id === updated.id ? updated : i))
          : [...library, updated];
    const radios = state.radios.map((radio) => {
      const r =
        remove && radio.personalId === updated.id
          ? { ...radio, personalId: undefined, usePersonal: false }
          : radio;
      if (!remove && selected.includes(r.id)) {
        return r.imageId === updated.id
          ? r
          : { ...r, imageId: updated.id, usePersonal: false };
      }
      return r.imageId === updated.id
        ? { ...r, imageId: undefined, usePersonal: false }
        : r;
    });
    busy(true);
    void save({ ...state, library: next, radios });
  }
  function gallery(list: ModelImage[]) {
    return (
      <div className="gallery">
        {list.map((i) => (
          <button key={i.id} onClick={() => open(i)}>
            <figure>
              <img className="photo" src={i.src} alt="" />
            </figure>
            <strong>
              {miniImages.includes(i) ? i.name.split(" · ")[1] : i.name}
            </strong>
            <small>{used(i).length} assigned</small>
          </button>
        ))}
      </div>
    );
  }
  return (
    <div ref={panel} className="library">
      {!image ? (
        <>
          <h2>Radio Image Library</h2>
          <button
            className="primary"
            onClick={() => open({ id: crypto.randomUUID(), name: "", src: "" })}
          >
            <Plus size={18} />
            Add image
          </button>
          <p>Choose an image to assign it to one or more radios.</p>
          <h3>Baofeng UV-5G Mini</h3>
          {gallery(miniImages)}
          <h3>My images</h3>
          {library.length ? (
            gallery(library)
          ) : (
            <small>
              Photos saved on radios appear here automatically. Custom images
              stay on this device and travel with encrypted backups.
            </small>
          )}
          <footer>
            <button className="download" onClick={close}>
              Done
            </button>
          </footer>
        </>
      ) : (
        <>
          <button
            className="libraryBack"
            disabled={loading}
            onClick={() => open()}
          >
            <ChevronLeft size={17} />
            Library
          </button>
          <h2>
            {custom ? (existing ? "Edit image" : "Add image") : image.name}
          </h2>
          {image.src && (
            <figure>
              <img
                className="photo"
                src={image.src}
                alt={image.name || "Preview"}
              />
            </figure>
          )}
          {removing ? (
            <>
              <p>
                Delete {image.name} and remove its link from{" "}
                {used(image).length} radios? This also detaches this image from{" "}
                {state.radios.filter((r) => r.personalId === image.id).length}{" "}
                individual photos.
              </p>
              <footer>
                <button onClick={() => confirm(false)}>Cancel</button>
                <button
                  className="primary"
                  disabled={loading}
                  onClick={() => apply(true)}
                >
                  Delete image
                </button>
              </footer>
            </>
          ) : (
            <>
              {custom && (
                <>
                  <label className="picker">
                    <Camera />
                    {image.src ? "Replace shared image" : "Choose image"}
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
                          const src = await photo(file);
                          edit(
                            (prev) =>
                              prev && {
                                ...prev,
                                src,
                                name:
                                  prev.name ||
                                  file.name
                                    .replace(/\.[^.]+$/, "")
                                    .slice(0, 80),
                              },
                          );
                        } catch {
                          warn(
                            "Choose a readable JPG, PNG or WebP up to 15 MB.",
                          );
                        } finally {
                          busy(false);
                        }
                      }}
                    />
                  </label>
                  <label className="libraryName">
                    Image name
                    <input
                      maxLength={80}
                      placeholder="Model and finish"
                      value={image.name}
                      onChange={(e) => edit({ ...image, name: e.target.value })}
                    />
                  </label>
                  {existing && (
                    <small>
                      Replacing this image updates every linked radio, including
                      individual photos.
                    </small>
                  )}
                  {(duplicate || error) && (
                    <p role="alert">
                      {duplicate ? "Choose a different image name." : error}
                    </p>
                  )}
                </>
              )}
              <h3>Assign radios · {selected.length}</h3>
              <small>
                {state.demo ? "These are sample radios. " : ""}New assignments
                switch the displayed image. Individual photos stay available
                under Photo.
              </small>
              {state.radios.length > 6 && (
                <input
                  type="search"
                  placeholder="Search radios or models"
                  value={query}
                  onChange={(e) => search(e.target.value)}
                />
              )}
              {filtered.map((r) => (
                <label key={r.id} className="check libraryCheck">
                  <input
                    type="checkbox"
                    checked={selected.includes(r.id)}
                    onChange={(e) =>
                      pick(
                        e.target.checked
                          ? [...selected, r.id]
                          : selected.filter((id) => id !== r.id),
                      )
                    }
                  />
                  <span>
                    {r.id}
                    <small>
                      {r.model}
                      {r.imageId
                        ? " · " + all.find((i) => i.id === r.imageId)?.name
                        : ""}
                      {(r.photo || r.personalId) &&
                      (!r.imageId || r.usePersonal)
                        ? " · Individual photo"
                        : ""}
                    </small>
                  </span>
                </label>
              ))}
              {query && !filtered.length && <p>No matching radios.</p>}
              {existing && (
                <button
                  disabled={loading}
                  onClick={() => {
                    confirm(true);
                    panel.current?.closest("dialog")?.scrollTo(0, 0);
                  }}
                >
                  Delete image…
                </button>
              )}
              <footer>
                <button disabled={loading} onClick={() => open()}>
                  Cancel
                </button>
                <button
                  className="primary"
                  disabled={
                    loading || !image.src || !image.name.trim() || duplicate
                  }
                  onClick={() => apply()}
                >
                  {loading
                    ? "Working…"
                    : custom
                      ? "Save image"
                      : "Save assignments"}
                </button>
              </footer>
            </>
          )}
        </>
      )}
    </div>
  );
}
