// /api/stripe-setup: one-off setup of the live Stripe account, run once by Claude with Tony's OK.
//  - creates the webhook that tells us when a checkout is paid (secret kept in Netlify Blobs, never shown)
//  - creates the Alice Club members' code ALICECLUB10 (10% off)
// Safe to call again: it only creates what's missing and never returns any secret.
import type { Config } from "@netlify/functions";
import { getStore } from "@netlify/blobs";
import { MEMBER_CODE_HINT } from "../../shop/catalogue.mjs";

const S = "https://api.stripe.com/v1";
const json = (o: any, status = 200) => new Response(JSON.stringify(o, null, 1), { status, headers: { "content-type": "application/json", "cache-control": "no-store" } });

export default async (req: Request) => {
  const key = Netlify.env.get("STRIPE_SECRET_KEY");
  if (!key) return json({ error: "STRIPE_SECRET_KEY not set" }, 503);
  const site = Netlify.env.get("SITE_URL") || new URL(req.url).origin;
  const H = { Authorization: `Bearer ${key}`, "Content-Type": "application/x-www-form-urlencoded" };
  const call = async (method: string, path: string, body?: Record<string, string>) => {
    const r = await fetch(`${S}${path}`, { method, headers: H, body: body ? new URLSearchParams(body) : undefined });
    const j = await r.json();
    if (!r.ok) throw new Error(`${path}: ${j.error?.message || r.status}`);
    return j;
  };
  const store = getStore({ name: "config", consistency: "strong" });
  const out: any = { livemode: key.startsWith("sk_live") || key.startsWith("rk_live") };

  try {
    // 1. Webhook
    const url = `${site}/api/stripe-webhook`;
    const saved: any = await store.get("stripe-webhook", { type: "json" });
    if (saved?.url === url && saved?.secret) out.webhook = "already set up";
    else {
      const list = await call("GET", "/webhook_endpoints?limit=100");
      for (const w of list.data) if (w.url === url) await call("DELETE", `/webhook_endpoints/${w.id}`); // can't recover an old secret, so replace it
      const w = await call("POST", "/webhook_endpoints", { url, "enabled_events[0]": "checkout.session.completed", description: "Alice Park shop: paid orders go to Printful" });
      await store.setJSON("stripe-webhook", { id: w.id, url, secret: w.secret, created: new Date().toISOString() });
      out.webhook = `created for ${url}`;
    }
    // 2. Members' code
    const code = MEMBER_CODE_HINT;
    const existing = await call("GET", `/promotion_codes?code=${code}&limit=1`);
    if (existing.data.length) out.promo = `${code} already exists`;
    else {
      const c = await call("POST", "/coupons", { percent_off: "10", duration: "once", name: "Alice Club 10% off" });
      // Stripe's newer API takes the coupon under promotion[]; older versions take coupon directly
      try { await call("POST", "/promotion_codes", { "promotion[type]": "coupon", "promotion[coupon]": c.id, code }); }
      catch { await call("POST", "/promotion_codes", { coupon: c.id, code }); }
      out.promo = `${code} created (10% off)`;
    }
    return json(out);
  } catch (e) {
    return json({ ...out, error: String(e) }, 500);
  }
};

export const config: Config = { path: "/api/stripe-setup" };
