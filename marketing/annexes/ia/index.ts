import { buildPrompt, check, messagesOf, readInput, takeTask, weight } from "./logic.ts";

/** IA de Réseau & Vente : commandes, questions, photos de stock et de reçus, aide, bilan du soir, textes de publicité.
    Sans secret ANTHROPIC_API_KEY elle est éteinte : rien n'est simulé, rien n'est facturé. Les photos ne sont jamais gardées. */
const env = (k: string, or = ""): string => (globalThis as any).Deno?.env.get(k) || or;
const SITE = "https://basiluatresor54-cmyk.github.io", MAX = 3_400_000;
const cors = { "Access-Control-Allow-Origin": env("IA_ORIGIN", SITE), "Access-Control-Allow-Headers": "authorization, content-type, apikey, x-client-info", "Access-Control-Allow-Methods": "POST, OPTIONS", Vary: "Origin" };
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });
async function rpc<T>(fn: string, args: unknown, key: string, token = key): Promise<T> {
  const r = await fetch(`${env("SUPABASE_URL")}/rest/v1/rpc/${fn}`, { method: "POST", headers: { apikey: key, Authorization: `Bearer ${token}`, "Content-Type": "application/json" }, body: JSON.stringify(args) }), text = await r.text();
  if (!r.ok) { let m = text; try { m = JSON.parse(text).message; } catch { /* texte brut */ } throw new Error(m || String(r.status)); }
  return (text ? JSON.parse(text) : null) as T;
}
export async function handler(req: Request): Promise<Response> {
  if (req.method === "OPTIONS") return new Response(null, { headers: cors }); if (req.method !== "POST") return json({ error: "method" }, 405);
  const token = /^Bearer (.+)$/.exec(req.headers.get("Authorization") ?? "")?.[1] ?? "", key = req.headers.get("apikey") || env("SUPABASE_ANON_KEY");
  if (!token) return json({ error: "login" }, 401); if (Number(req.headers.get("content-length") ?? 0) > MAX) return json({ error: "too_big" }, 413);
  const raw = await req.json().catch(() => null), shop = String(raw?.shop ?? ""); if (!/^[0-9a-f-]{36}$/i.test(shop)) return json({ error: "bad" }, 400);
  const on = !!env("ANTHROPIC_API_KEY"), refused = (e: unknown) => { const m = (e as Error).message; return /ia_quota/.test(m) ? json({ error: "quota" }, 429) : /ia_inactive/.test(m) ? json({ error: "subscription_expired" }, 403) : json({ error: "denied" }, 403); };
  if (raw?.task === "state") { try { return json({ on, left: await rpc<number>("ia_left", { p_shop: shop }, key, token) }); } catch (e) { return refused(e); } }
  const input = readInput(raw); if (!input) return json({ error: "bad" }, 400); if (!on) return json({ error: "not_configured" }, 503);
  // Le rôle, la boutique, l'abonnement et le quota sont vérifiés par la base, avec le jeton de la personne.
  let left: number; try { left = await rpc<number>("ia_take", { p_shop: shop, p_task: takeTask(input) }, key, token); } catch (e) { return refused(e); }
  const done = (i: number, o: number, ok: boolean) => rpc("ia_done", { p_shop: shop, p_in: i, p_out: o, p_ok: ok, p_n: weight(input) }, env("SUPABASE_SERVICE_ROLE_KEY")).catch((e) => console.error("ia_done", (e as Error).message));
  let tin = 0, tout = 0;
  try {
    const p = buildPrompt(input), r = await fetch(env("AI_URL", "https://api.anthropic.com/v1/messages"), { method: "POST", signal: AbortSignal.timeout(90_000), headers: { "x-api-key": env("ANTHROPIC_API_KEY"), "anthropic-version": "2023-06-01", "Content-Type": "application/json" },
      body: JSON.stringify({ model: env("AI_MODEL", "claude-haiku-5-5"), max_tokens: p.max, thinking: { type: "disabled" }, system: p.fixed ? [{ type: "text", text: p.fixed, cache_control: { type: "ephemeral" } }, { type: "text", text: p.system }] : p.system, messages: messagesOf(input, p.user) }) });
    if (!r.ok) { const why = await r.text(); console.error("ai", r.status, why.slice(0, 200)); await done(0, 0, false); return json({ error: r.status === 401 || r.status === 403 ? "ai_key" : /credit balance/i.test(why) ? "ai_credit" : "ai_unavailable" }, 502); }
    const d: any = await r.json(), text = (d.content ?? []).filter((c: any) => c.type === "text").map((c: any) => c.text).join("").trim();
    tin = Math.round((d.usage?.input_tokens ?? 0) + 1.25 * (d.usage?.cache_creation_input_tokens ?? 0) + .1 * (d.usage?.cache_read_input_tokens ?? 0)); tout = d.usage?.output_tokens ?? 0;
    if (d.stop_reason === "max_tokens") { await done(tin, tout, false); return json({ error: "too_long" }, 502); }
    if (!text || d.stop_reason === "refusal") throw new Error(`réponse ${d.stop_reason}`);
    const out = check(text, input); await done(tin, tout, true); return json({ ...out, left });
  } catch (e) { console.error("ai", (e as Error).message); await done(tin, tout, false); return json({ error: "ai_unavailable" }, 502); }
}
(globalThis as any).Deno?.serve?.(handler);
