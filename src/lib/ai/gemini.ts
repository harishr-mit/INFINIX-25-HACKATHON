// Server-only (reads GEMINI_API_KEY; never import from a client component). Never throws; null on any failure.
const cache = new Map<string, { at: number; text: string }>();
const TTL = 10 * 60_000;

export async function askGemini(prompt: string, opts: { json?: boolean; system?: string } = {}): Promise<string | null> {
  const key = process.env.GEMINI_API_KEY;
  if (!key) { console.warn("[gemini] fallback: GEMINI_API_KEY not set"); return null; }
  const ck = JSON.stringify([prompt, opts.json, opts.system]);
  const hit = cache.get(ck);
  if (hit && Date.now() - hit.at < TTL) return hit.text;
  const model = process.env.GEMINI_MODEL ?? "gemini-3.5-flash-lite";
  const body = JSON.stringify({
    contents: [{ role: "user", parts: [{ text: prompt }] }],
    ...(opts.system ? { systemInstruction: { parts: [{ text: opts.system }] } } : {}),
    generationConfig: { maxOutputTokens: 4096, ...(opts.json ? { responseMimeType: "application/json" } : {}) },
  });
  let why = "";
  for (let i = 0; i < 2; i++) { // one retry: transient 429/5xx/timeouts are the common failure
    try {
      const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
        method: "POST", headers: { "Content-Type": "application/json", "x-goog-api-key": key }, body, cache: "no-store", signal: AbortSignal.timeout(20_000),
      });
      if (!r.ok) { why = `http ${r.status}`; if (r.status === 429 || r.status >= 500) { await new Promise((ok) => setTimeout(ok, 800)); continue; } break; }
      const j = await r.json();
      const text = (j.candidates?.[0]?.content?.parts ?? []).map((p: { text?: string; thought?: boolean }) => (p.thought ? "" : p.text ?? "")).join("");
      if (text) { cache.set(ck, { at: Date.now(), text }); return text; }
      why = `empty (${j.candidates?.[0]?.finishReason ?? j.promptFeedback?.blockReason ?? "no candidates"})`;
    } catch (e) { why = (e as Error).name; }
  }
  console.warn(`[gemini] fallback: ${why}`);
  return null;
}
