// Server-only (reads GEMINI_API_KEY; never import from a client component). Never throws; null on any failure.
const cache = new Map<string, { at: number; text: string }>();
const TTL = 10 * 60_000;

export async function askGemini(prompt: string, opts: { json?: boolean; system?: string } = {}): Promise<string | null> {
  const key = process.env.GEMINI_API_KEY;
  if (!key) return null;
  const ck = JSON.stringify([prompt, opts.json, opts.system]);
  const hit = cache.get(ck);
  if (hit && Date.now() - hit.at < TTL) return hit.text;
  try {
    const model = process.env.GEMINI_MODEL ?? "gemini-3.5-flash-lite";
    const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": key },
      body: JSON.stringify({
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        ...(opts.system ? { systemInstruction: { parts: [{ text: opts.system }] } } : {}),
        ...(opts.json ? { generationConfig: { responseMimeType: "application/json" } } : {}),
      }),
      signal: AbortSignal.timeout(15_000),
    });
    if (!r.ok) return null;
    const text = (await r.json()).candidates?.[0]?.content?.parts?.map((p: { text?: string }) => p.text ?? "").join("") ?? "";
    if (!text) return null;
    cache.set(ck, { at: Date.now(), text });
    return text;
  } catch { return null; }
}
