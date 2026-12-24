// Inside the app every picture, model and sound travels in the page itself, so the game starts without internet.
export function packed(path) {
  const e = document.querySelector(`script[data-file="${path}"]`);
  return e ? `data:${e.dataset.kind};base64,${e.textContent}` : path;
}

// Phones drop a request now and then; each file gets three tries before the game does without it.
export async function get(url, kind = 'arrayBuffer') {
  for (let i = 0; i < 3; i++) {
    try {
      const r = await fetch(packed(url));
      if (r.ok) return await r[kind]();
      if (r.status === 404) return null;
    } catch {
      /* try again */
    }
    await new Promise(ok => setTimeout(ok, 250 * (i + 1)));
  }
  return null;
}
