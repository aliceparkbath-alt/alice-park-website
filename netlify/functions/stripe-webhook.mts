// POST /api/stripe-webhook: Stripe tells us a checkout was paid; we send the order to Printful.
// Orders go to Printful as DRAFTS unless PRINTFUL_CONFIRM=true, so the first few can be checked by eye.
import type { Config } from "@netlify/functions";
import { PRODUCTS } from "../../shop/catalogue.mjs";

const PF = "https://api.printful.com";

// Our colour keys -> Printful colour names (first match wins)
const COLOUR_NAMES: Record<string, string[]> = {
  black: ["Black"], white: ["White"], grey: ["Heather Grey", "Cool Heather Grey"], darkgrey: ["Dark Grey"],
  green: ["Green Bay"], spruce: ["Spruce"],
};
// Printful embroidery thread palette (closest to our brand colours)
const T = { white: "#FFFFFF", black: "#000000", grey: "#96A1A8", orange: "#E25C27", green: "#01784E" };
const THREADS: Record<string, { light: string[]; dark: string[] }> = {
  cup: { light: [T.green], dark: [T.white] },
  soul: { light: [T.black, T.green, T.orange, T.grey], dark: [T.white, T.orange, T.grey] },
  cupline: { light: [T.green, T.orange], dark: [T.white, T.orange] },
  seal: { light: [T.green, T.black, T.orange], dark: [T.orange, T.white] },
};
const DARK = new Set(["black", "darkgrey", "green", "spruce", "grey"]);

const ART: Record<string, string> = {
  original: "d1-original", seal: "d2-seal", soul: "d3-soul",
  cup: "emb-cup", cupline: "emb-cupline",
};
function artUrl(site: string, design: string, dark: boolean) {
  if (design === "cup") return `${site}/brand/designs/emb-cup-${dark ? "white" : "green"}.png`;
  return `${site}/brand/designs/${ART[design]}-${dark ? "dark" : "light"}.png`;
}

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

const variantCache = new Map<number, any[]>();
async function variants(pfId: number) {
  if (!variantCache.has(pfId)) {
    const r = await fetch(`${PF}/products/${pfId}`);
    const j = await r.json();
    variantCache.set(pfId, j.result?.variants || []);
  }
  return variantCache.get(pfId)!;
}
const norm = (s: string) => String(s || "").toLowerCase().replace(/[^a-z0-9]/g, "");

async function pickVariant(p: any, colour: string, size: string) {
  const vs = await variants(p.pf);
  const ukOk = (v: any) => v.availability_status?.some((a: any) => a.region === "UK" && a.status === "in_stock");
  const names = p.id === "mug" ? ["Orange"] : COLOUR_NAMES[colour] || [colour];
  let pool = vs.filter((v: any) => !v.color || names.some((n) => norm(v.color) === norm(n)));
  if (p.sizes.length > 1) pool = pool.filter((v: any) => norm(v.size) === norm(size));
  const v = pool.find(ukOk) || pool[0];
  if (!v) throw new Error(`No Printful variant for ${p.id} ${colour} ${size}`);
  return v.id as number;
}

function files(p: any, design: string, colour: string, size: string, site: string) {
  const dark = DARK.has(colour);
  const url = artUrl(site, design, dark);
  const area = { area_width: 1800, area_height: 2400 };
  if (p.shape === "canvas") {
    const k = size.startsWith("12") ? "sq" : size.startsWith("16") ? "45" : "23";
    const d = design === "seal" ? "d2-seal" : "d3-soul";
    return { files: [{ type: "default", url: `${site}/brand/canvas/${d}-${colour === "white" ? "white" : "black"}-${k}.jpg` }] };
  }
  switch (p.shape) {
    case "cap": case "beanie":
      return { files: [{ type: "embroidery_front", url }], options: [{ id: "thread_colors", value: THREADS[design]?.[dark ? "dark" : "light"] || [T.white] }] };
    case "gilet":
      return { files: [{ type: "front", url, position: { ...area, width: 460, height: 460, top: 260, left: 1080 } }] };
    case "mug": case "enamel": case "travel":
      return { files: [{ type: "default", url }] };
    case "tote":
      return { files: [{ type: "front", url, position: { ...area, width: 1200, height: 1200, top: 500, left: 300 } }] };
    default: {
      const w = design === "seal" ? 1050 : 1150;
      return { files: [{ type: "front", url, position: { ...area, width: w, height: w, top: 220, left: (1800 - w) / 2 } }] };
    }
  }
}

export default async (req: Request) => {
  const secret = Netlify.env.get("STRIPE_WEBHOOK_SECRET");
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

  try {
    const items = [];
    for (const entry of cart.split(";").filter(Boolean)) {
      const [id, design, colour, size, qty] = entry.split(":");
      const p = PRODUCTS.find((x) => x.id === id);
      if (!p) throw new Error(`Unknown product ${id}`);
      items.push({ variant_id: await pickVariant(p, colour, size), quantity: Number(qty) || 1, name: p.name, ...files(p, design, colour, size, site) });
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
    const headers: Record<string, string> = { Authorization: `Bearer ${pfToken}`, "Content-Type": "application/json" };
    const storeId = Netlify.env.get("PRINTFUL_STORE_ID");
    if (storeId) headers["X-PF-Store-Id"] = storeId;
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
