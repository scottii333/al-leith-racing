import Image from "next/image";

const SESSION_KEY = "alr-gate-shown";

// Runs synchronously before paint (same no-FOUC technique next-themes uses
// for its own inline script) so a repeat visit within the session never
// flashes the gate before hiding it. Arriving from the app page always opens
// the gate, because that page closed it before leaving.
const SKIP_SCRIPT = `
(function () {
  try {
    var fromAppPage = /^https?:\\/\\/app\\./.test(document.referrer);
    if (sessionStorage.getItem("${SESSION_KEY}") === "1" && !fromAppPage) {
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
      <div className="starting-gate__logo absolute inset-0 flex flex-col items-center justify-center gap-4">
        {/* Old-money white backing, like the logo in the header and footer. */}
        <span className="flex items-center justify-center bg-beige-50 p-3 shadow-2xl shadow-black/40 lg:p-4">
          <Image
            src="/leith-logo.png"
            alt=""
            width={96}
            height={96}
            loading="eager"
            className="h-16 w-16 object-contain lg:h-20 lg:w-20"
          />
        </span>
        <span className="font-serif text-xl font-semibold tracking-[0.14em] text-beige-50 uppercase sm:text-2xl lg:text-3xl">
          Al Leith Racing
        </span>
      </div>
      <script dangerouslySetInnerHTML={{ __html: SKIP_SCRIPT }} />
    </div>
  );
}
