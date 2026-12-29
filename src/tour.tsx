import { useLayoutEffect, useRef } from "react";
const steps = [
  [
    "main section",
    "Check your collection",
    "Use the status counts to filter radios. Current means you confirmed a program manually.",
  ],
  [
    "article .card",
    "Edit a radio",
    "Select a radio. Choose Current only if the intended program is installed. Open Photo for a model image or individual photo. Assign images in bulk from More → Radio Image Library.",
  ],
  [
    "main .row, main .panel",
    "Connect a program",
    "Your inventory supplies program names. Open a program to see assigned radios and import its channel file.",
  ],
  [
    "main label",
    "Search channels",
    "Search by memory, name or frequency. Reference lists are for lookup only. Open Manage to import a missing list.",
  ],
  [
    "main .importFold summary",
    "Import your files",
    "Expand Import files & templates for inventory, radios, programs or channels. Replay this tour from More.",
  ],
];
export function Tour({
  step,
  move,
  hasRadio,
}: {
  step: number;
  move: (i: number) => void;
  hasRadio: boolean;
}) {
  const panel = useRef<HTMLDivElement>(null);
  const [selector, title, description] =
    step === 1 && !hasRadio
      ? [
          "main .actions",
          "Add a radio",
          "Choose Add radio to enter equipment details and a photo.",
        ]
      : steps[step];
  useLayoutEffect(() => {
    const target =
      document.querySelector<HTMLElement>(selector) ??
      document.querySelector<HTMLElement>("main h1")!;
    const box = panel.current!;
    function position() {
      target.classList.add("spotlight");
      const bounds = target.getBoundingClientRect();
      const space = innerHeight - box.offsetHeight - 46;
      const y = Math.max(12, (space - bounds.height) / 2);
      window.scrollTo(0, Math.max(0, scrollY + bounds.top - y));
      const rect = target.getBoundingClientRect();
      box.style.left =
        Math.max(
          10,
          Math.min(
            innerWidth - box.offsetWidth - 10,
            rect.left + (rect.width - box.offsetWidth) / 2,
          ),
        ) + "px";
      box.style.top =
        Math.max(
          8,
          Math.min(innerHeight - box.offsetHeight - 12, rect.bottom + 20),
        ) + "px";
    }
    const escape = (e: KeyboardEvent) => {
      if (e.key === "Escape") move(-1);
    };
    position();
    box.focus({ preventScroll: true });
    const observer = new ResizeObserver(position);
    observer.observe(target);
    observer.observe(box);
    window.addEventListener("resize", position);
    window.addEventListener("keydown", escape);
    return () => {
      target.classList.remove("spotlight");
      observer.disconnect();
      window.removeEventListener("resize", position);
      window.removeEventListener("keydown", escape);
      window.scrollTo(0, 0);
    };
  }, [step, selector]);
  return (
    <div
      className="coach"
      role="dialog"
      aria-modal="true"
      aria-label="Quick tour"
      tabIndex={-1}
      ref={panel}
    >
      <div aria-live="polite">
        <aside>
          Quick tour · {step + 1} of {steps.length}
        </aside>
        <h2>{title}</h2>
        <p>{description}</p>
      </div>
      <progress value={step + 1} max={steps.length} />
      <div className="actions">
        <button onClick={() => move(-1)}>Skip tour</button>
        {step > 0 && <button onClick={() => move(step - 1)}>Back</button>}
        <button
          className="primary"
          onClick={() => move(step === steps.length - 1 ? -1 : step + 1)}
        >
          {step === steps.length - 1 ? "Finish" : "Next"}
        </button>
      </div>
    </div>
  );
}
