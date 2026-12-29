// The link that carries a plan to WeCan's Build page. The plan is compressed into the part of the address after "#",
// which browsers do not send to a server. The form is set in WeCan's copy of the contract (DECISIONS.md, D11).
// No page, storage or network access, so `npm run check` runs the same code the site does.

export const WECAN_BUILD = "https://wecanjustbuildthings.dev/build/";
const MAX_DATA = 16000;

const base64url = bytes => {
  let s = "";
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
};

// The full address, or null when the plan has to travel as a file: it holds notes, it is too big, or this browser cannot
// compress it. The written plan is always left out, because WeCan can do its check without it.
export async function planLink(h) {
  if (h.provenance?.notes_included || h.pieces.some(p => p.notes)) return null;
  const { source_brief_markdown, ...plan } = h;
  try {
    const packed = new Blob([JSON.stringify(plan)]).stream().pipeThrough(new CompressionStream("deflate-raw"));
    const data = base64url(new Uint8Array(await new Response(packed).arrayBuffer()));
    return data.length <= MAX_DATA ? WECAN_BUILD + "#plan=1." + data : null;
  } catch { return null; }
}
