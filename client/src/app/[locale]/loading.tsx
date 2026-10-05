const GLASS_BLOCK =
  "skeleton-glass border border-beige-50/20 bg-navy-800/75 shadow-lg shadow-navy-950/30 backdrop-blur-xl";

// No next-intl here on purpose: Next's loading.tsx convention gets no
// route params, so reading the locale would require a dynamic (request-time)
// lookup — which would force every page in the app out of static rendering.
// Not worth it for a transient, non-content loading state.
//
// The page background stays whatever the current theme's normal background
// is (not hardcoded navy) — the header sits transparently on top of this
// area expecting theme-matched contrast (dark text on a light background in
// light mode), so flooding it with a solid dark panel would make the header
// text unreadable in light mode. Only the skeleton blocks themselves are
// navy-tinted glass.
export default function Loading() {
  return (
    <div className="relative min-h-[70svh] overflow-hidden px-4 py-16 sm:px-6 lg:px-8">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-24 -z-10 h-72 w-72 -translate-x-1/2 rounded-full bg-navy-500/25 blur-3xl"
      />
      <div
        role="status"
        aria-label="Loading"
        className="relative mx-auto flex max-w-6xl flex-col gap-6"
      >
        <div className={`h-64 w-full sm:h-80 ${GLASS_BLOCK}`} />
        <div className="grid gap-4 sm:grid-cols-3">
          <div className={`h-28 ${GLASS_BLOCK}`} />
          <div className={`h-28 ${GLASS_BLOCK}`} />
          <div className={`h-28 ${GLASS_BLOCK}`} />
        </div>
        <div className="flex flex-col gap-3">
          <div className={`h-4 w-2/3 ${GLASS_BLOCK}`} />
          <div className={`h-4 w-1/2 ${GLASS_BLOCK}`} />
          <div className={`h-4 w-5/6 ${GLASS_BLOCK}`} />
        </div>
      </div>
    </div>
  );
}
