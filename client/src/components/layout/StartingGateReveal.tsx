import Image from "next/image";

const SESSION_KEY = "alr-gate-shown";

// Runs synchronously before paint (same no-FOUC technique next-themes uses
// for its own inline script) so a repeat visit within the session never
// flashes the gate before hiding it.
const SKIP_SCRIPT = `
(function () {
  try {
    if (sessionStorage.getItem("${SESSION_KEY}") === "1") {
      document.getElementById("starting-gate").style.display = "none";
    } else {
      sessionStorage.setItem("${SESSION_KEY}", "1");
    }
  } catch (e) {}
})();
`;

/** Lets the gate play again on the next page load (used by the language switch). */
export function replayStartingGate() {
  try {
    sessionStorage.removeItem(SESSION_KEY);
  } catch {}
}

export function StartingGateReveal() {
  return (
    <div
      id="starting-gate"
      className="starting-gate pointer-events-none fixed inset-0 z-[100]"
      aria-hidden="true"
      suppressHydrationWarning
    >
      <div className="starting-gate__panel starting-gate__panel--left absolute inset-y-0 left-0 w-1/2 bg-navy-950" />
      <div className="starting-gate__panel starting-gate__panel--right absolute inset-y-0 right-0 w-1/2 bg-navy-950" />
      <div className="starting-gate__logo absolute inset-0 flex items-center justify-center">
        <Image
          src="/leith-logo.png"
          alt=""
          width={96}
          height={96}
          loading="eager"
          className="h-20 w-20 object-contain lg:h-24 lg:w-24"
        />
      </div>
      <script dangerouslySetInnerHTML={{ __html: SKIP_SCRIPT }} />
    </div>
  );
}
