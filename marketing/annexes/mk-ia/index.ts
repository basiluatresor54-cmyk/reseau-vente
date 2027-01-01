import { buildPrompt, guard, readInput } from "./assistant.ts";
import { checkMore, promptMore, readMore } from "./more.ts";

/** Assistant IA de BASILUA Marketing, dans la base de Réseau & Vente. Sans secret ANTHROPIC_API_KEY il est éteint : rien n'est simulé, rien n'est facturé. */
const env = (k: string, or = ""): string => (globalThis as any).Deno?.env.get(k) || or;
const SITE = "https://basiluatresor54-cmyk.github.io";
const cors = { "Access-Control-Allow-Origin": env("MK_ORIGIN", SITE), "Access-Control-Allow-Headers": "authorization, content-type, apikey, x-client-info", "Access-Control-Allow-Methods": "POST, OPTIONS", Vary: "Origin" };
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });
async function rpc<T>(fn: string, args: unknown, key: string, token = key): Promise<T> {
  const r = await fetch(`${env("SUPABASE_URL")}/rest/v1/rpc/${fn}`, { method: "POST", headers: { apikey: key, Authorization: `Bearer ${token}`, "Content-Type": "application/json" }, body: JSON.stringify(args) }), text = await r.text();
  if (!r.ok) { let m = text; try { m = JSON.parse(text).message; } catch { /* texte brut */ } throw new Error(m || String(r.status)); }
  return (text ? JSON.parse(text) : null) as T;
}
export async function handler(req: Request): Promise<Response> {
  if (req.method === "OPTIONS") return new Response(null, { headers: cors }); if (req.method !== "POST") return json({ error: "method" }, 405);
  const token = /^Bearer (.+)$/.exec(req.headers.get("Authorization") ?? "")?.[1] ?? "", key = req.headers.get("apikey") || env("SUPABASE_ANON_KEY"), raw = await req.json().catch(() => null), shop = String(raw?.shop ?? "");
  if (!token) return json({ error: "login" }, 401); if (Number(req.headers.get("content-length") ?? 0) > 3_400_000) return json({ error: "bad" }, 413); if (!/^[0-9a-f-]{36}$/i.test(shop)) return json({ error: "bad" }, 400);
  const on = !!env("ANTHROPIC_API_KEY"), refused = (e: unknown) => { const m = (e as Error).message; return /ai_quota/.test(m) ? json({ error: "ai_quota" }, 429) : /mk_inactive/.test(m) ? json({ error: "subscription_expired" }, 403) : json({ error: "denied" }, 403); };
  // Le rôle et la boutique sont vérifiés par la base, avec le jeton de la personne.
  if (raw?.task === "state") { try { return json({ on, left: await rpc<number>("mk_ai_left", { p_shop: shop }, key, token) }); } catch (e) { return refused(e); } }
  const more = readMore(raw), input = more ? null : readInput(raw); if (!input && !more) return json({ error: "bad" }, 400); if (!on) return json({ error: "not_configured" }, 503);
  let left: number; try { left = await rpc<number>("mk_ai_take", { p_shop: shop }, key, token); } catch (e) { return refused(e); }
  const done = (i: number, o: number, ok: boolean) => rpc("mk_ai_done", { p_shop: shop, p_in: i, p_out: o, p_ok: ok }, env("SUPABASE_SERVICE_ROLE_KEY")).catch((e) => console.error("mk_ai_done", (e as Error).message));
  try {
    const p = more ? promptMore(more) : { ...buildPrompt(input!), max: 1500 }, r = await fetch(env("AI_URL", "https://api.anthropic.com/v1/messages"), { method: "POST", signal: AbortSignal.timeout(60_000), headers: { "x-api-key": env("ANTHROPIC_API_KEY"), "anthropic-version": "2023-06-01", "Content-Type": "application/json" },
      // Sans « réflexion » : sinon elle est facturée et peut couper le message.
      body: JSON.stringify({ model: env("AI_MODEL", "claude-haiku-5-5"), max_tokens: p.max, thinking: { type: "disabled" }, system: p.system, messages: [{ role: "user", content: p.user }] }) });
    if (!r.ok) { const why = await r.text(); console.error("ai", r.status, why.slice(0, 200)); await done(0, 0, false); return json({ error: r.status === 401 || r.status === 403 ? "ai_key" : /credit balance/i.test(why) ? "ai_credit" : "ai_unavailable" }, 502); }
    const d: any = await r.json(), text = (d.content ?? []).filter((c: any) => c.type === "text").map((c: any) => c.text).join("").trim(); if (!text || d.stop_reason === "max_tokens" || d.stop_reason === "refusal") throw new Error(`réponse ${d.stop_reason}`);
    const out = more ? checkMore(text, more) : guard(text, input!); await done(d.usage?.input_tokens ?? 0, d.usage?.output_tokens ?? 0, true); return json({ ...out, left });
  } catch (e) { console.error("ai", (e as Error).message); await done(0, 0, false); return json({ error: "ai_unavailable" }, 502); }
}
(globalThis as any).Deno?.serve?.(handler);
