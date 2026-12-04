// POST /api/stripe-webhook: Stripe tells us a checkout was paid; we send the order to Printful.
// Orders go to Printful as DRAFTS unless PRINTFUL_CONFIRM=true, so the first few can be checked by eye.
import type { Config } from "@netlify/functions";
import { getStore } from "@netlify/blobs";
import { PRODUCTS } from "../../shop/catalogue.mjs";
import { PF, pickVariant, printfiles, areaFor, spot, position, threadsFor, threadKey, pfHeaders } from "../lib/printful.mts";

async function verify(raw: string, header: string | null, secret: string) {
  if (!header) return false;
  const parts = Object.fromEntries(header.split(",").map((kv) => kv.split("=") as [string, string]));
  const t = parts.t, sig = header.split(",").filter((p) => p.startsWith("v1=")).map((p) => p.slice(3));
  if (!t || !sig.length || Math.abs(Date.now() / 1000 - Number(t)) > 600) return false;
  const k = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const mac = await crypto.subtle.sign("HMAC", k, new TextEncoder().encode(`${t}.${raw}`));
  const hex = [...new Uint8Array(mac)].map((b) => b.toString(16).padStart(2, "0")).join("");
  return sig.includes(hex);
}

async function orderFiles(p: any, design: string, colour: string, size: string, site: string, variantId: number, h: Record<string, string>) {
  const sp = spot(p, design, colour, size, site);
  const info = await printfiles(p.pf, h);
  const pos = position(sp, areaFor(info, variantId, sp.placement));
  const out: any = { files: [{ type: sp.placement, url: sp.url, position: pos }] };
  if (sp.threads) out.options = [{ id: threadKey(sp.placement), value: threadsFor(design, colour) }];
  return out;
}

export default async (req: Request) => {
  // signing secret: set by hand in Netlify, or saved automatically by /api/stripe-setup
  const saved: any = await getStore({ name: "config", consistency: "strong" }).get("stripe-webhook", { type: "json" }).catch(() => null);
  const secret = Netlify.env.get("STRIPE_WEBHOOK_SECRET") || saved?.secret;
  const pfToken = Netlify.env.get("PRINTFUL_TOKEN");
  if (!secret || !pfToken) return new Response("Not configured", { status: 503 });

  const raw = await req.text();
  if (!(await verify(raw, req.headers.get("stripe-signature"), secret))) return new Response("Bad signature", { status: 400 });
  const event = JSON.parse(raw);
  if (event.type !== "checkout.session.completed") return new Response("ignored");
  const s = event.data.object;
  if (s.payment_status !== "paid") return new Response("not paid");

  const site = Netlify.env.get("SITE_URL") || new URL(req.url).origin;
  const cart = Object.keys(s.metadata || {}).filter((k) => k.startsWith("cart")).sort().map((k) => s.metadata[k]).join("");
  const ship = s.collected_information?.shipping_details || s.shipping_details || {};
  const addr = ship.address || s.customer_details?.address || {};

  const H = pfHeaders(pfToken, Netlify.env.get("PRINTFUL_STORE_ID"));
  try {
    const items = [];
    for (const entry of cart.split(";").filter(Boolean)) {
      const [id, design, colour, size, qty] = entry.split(":");
      const p = PRODUCTS.find((x) => x.id === id);
      if (!p) throw new Error(`Unknown product ${id}`);
      const vid = await pickVariant(p, colour, size);
      items.push({ variant_id: vid, quantity: Number(qty) || 1, name: p.name, ...(await orderFiles(p, design, colour, size, site, vid, H)) });
    }
    const order = {
      external_id: String(s.id).replace(/[^A-Za-z0-9_-]/g, "").slice(-32),
      shipping: "STANDARD",
      recipient: {
        name: ship.name || s.customer_details?.name || "Alice Park customer",
        address1: addr.line1, address2: addr.line2 || undefined, city: addr.city,
        zip: addr.postal_code, country_code: addr.country || "GB",
        email: s.customer_details?.email, phone: s.customer_details?.phone || undefined,
      },
      items,
      packing_slip: { email: "hello@alicepark.co.uk", message: "Thank you for supporting Alice Park Café, the café with soul. Printed & posted in the UK." },
    };
    const confirm = Netlify.env.get("PRINTFUL_CONFIRM") === "true";
    const headers = H;
    const r = await fetch(`${PF}/orders${confirm ? "?confirm=true" : ""}`, { method: "POST", headers, body: JSON.stringify(order) });
    const j = await r.json();
    if (!r.ok) {
      // Duplicate external_id means Stripe retried an order we already sent: that's fine.
      if (/external.?id/i.test(JSON.stringify(j))) return new Response("already sent");
      console.error("Printful error", JSON.stringify(j));
      return new Response("Printful error", { status: 500 }); // Stripe will retry
    }
    console.log(`Printful order ${j.result?.id} created (${confirm ? "confirmed" : "draft"}) for ${s.id}`);
    return new Response("ok");
  } catch (e) {
    console.error("Order failed", String(e));
    return new Response("error", { status: 500 });
  }
};

export const config: Config = { path: "/api/stripe-webhook", method: "POST" };
