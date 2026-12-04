// POST /api/checkout  { items: [{ id, design, colour, size, qty }] }
// Validates the basket against the catalogue and opens a Stripe Checkout session.
import type { Config, Context } from "@netlify/functions";
import { PRODUCTS, DESIGNS, COLOURS, DELIVERY, priceOf } from "../../shop/catalogue.mjs";

type Item = { id: string; design: string; colour: string; size: string; qty: number };

function form(obj: Record<string, unknown>, prefix = "", out = new URLSearchParams()) {
  for (const [k, v] of Object.entries(obj)) {
    const key = prefix ? `${prefix}[${k}]` : k;
    if (v === undefined || v === null) continue;
    if (typeof v === "object") form(v as Record<string, unknown>, key, out);
    else out.append(key, String(v));
  }
  return out;
}

export default async (req: Request, context: Context) => {
  if (req.method !== "POST") return Response.json({ error: "Method not allowed" }, { status: 405 });
  const key = Netlify.env.get("STRIPE_SECRET_KEY");
  if (!key) return Response.json({ error: "Checkout isn't open just yet. Leave your email below and we'll tell you the moment it is." }, { status: 503 });

  let body: { items?: Item[] };
  try { body = await req.json(); } catch { return Response.json({ error: "Bad request" }, { status: 400 }); }
  const items = (body.items || []).slice(0, 30);
  if (!items.length) return Response.json({ error: "Your basket is empty." }, { status: 400 });

  const lines: Record<string, unknown>[] = [];
  const compact: string[] = [];
  let subtotal = 0;
  for (const it of items) {
    const p = PRODUCTS.find((x) => x.id === it.id);
    const qty = Math.max(1, Math.min(10, Math.floor(Number(it.qty) || 1)));
    if (!p || !p.designs.includes(it.design) || !p.colours.includes(it.colour) || !p.sizes.includes(it.size)) {
      return Response.json({ error: "Something in your basket has changed. Please remove it and add it again." }, { status: 400 });
    }
    const unit = priceOf(p, it.size);
    subtotal += unit * qty;
    lines.push({
      quantity: qty,
      price_data: {
        currency: "gbp",
        unit_amount: unit,
        product_data: { name: p.name, description: `${DESIGNS[it.design].label} · ${COLOURS[it.colour].label} · ${it.size}` },
      },
    });
    compact.push([p.id, it.design, it.colour, it.size, qty].join(":"));
  }

  // Stripe metadata values are capped at 500 chars, so the basket is split across keys.
  const cartStr = compact.join(";");
  const metadata: Record<string, string> = {};
  for (let i = 0; i * 480 < cartStr.length; i++) metadata[`cart${i}`] = cartStr.slice(i * 480, (i + 1) * 480);

  const site = Netlify.env.get("SITE_URL") || context.site?.url || new URL(req.url).origin;
  const delivery = subtotal >= DELIVERY.freeOver ? 0 : DELIVERY.fee;

  const params = form({
    mode: "payment",
    success_url: `${site}/shop/?paid=1`,
    cancel_url: `${site}/shop/`,
    allow_promotion_codes: "true",
    billing_address_collection: "auto",
    phone_number_collection: { enabled: "true" },
    shipping_address_collection: { allowed_countries: { 0: "GB" } },
    shipping_options: {
      0: {
        shipping_rate_data: {
          type: "fixed_amount",
          display_name: delivery ? "UK delivery (printed & posted in the UK)" : "Free UK delivery (printed & posted in the UK)",
          fixed_amount: { amount: delivery, currency: "gbp" },
          delivery_estimate: { minimum: { unit: "business_day", value: 5 }, maximum: { unit: "business_day", value: 8 } },
        },
      },
    },
    line_items: Object.fromEntries(lines.map((l, i) => [i, l])),
    metadata,
    payment_intent_data: { description: "Alice Park shop order", metadata },
  });

  const r = await fetch("https://api.stripe.com/v1/checkout/sessions", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/x-www-form-urlencoded" },
    body: params,
  });
  const j = await r.json();
  if (!r.ok) {
    console.error("Stripe error", j?.error?.message);
    return Response.json({ error: "Sorry, we couldn't start checkout. Please try again." }, { status: 502 });
  }
  return Response.json({ url: j.url });
};

export const config: Config = { path: "/api/checkout", method: "POST" };
