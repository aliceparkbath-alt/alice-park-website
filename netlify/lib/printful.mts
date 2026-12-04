// Shared Printful helpers: used by the order webhook AND the mockup generator,
// so the photo mockups customers see match exactly what gets printed.
import { DESIGNS } from "../../shop/catalogue.mjs";

export const PF = "https://api.printful.com";

// Our colour keys -> Printful colour names (first match wins)
export const COLOUR_NAMES: Record<string, string[]> = {
  black: ["Black"], white: ["White"], grey: ["Heather Grey", "Cool Heather Grey", "Heather Gray"], darkgrey: ["Dark Grey", "Dark Heather Grey"],
  green: ["Green Bay"], spruce: ["Spruce"],
};
// Printful embroidery thread palette (closest to our brand colours)
const T = { white: "#FFFFFF", black: "#000000", grey: "#96A1A8", orange: "#E25C27", green: "#01784E" };
export const THREADS: Record<string, { light: string[]; dark: string[] }> = {
  cup: { light: [T.green], dark: [T.white] },
  soul: { light: [T.black, T.green, T.orange, T.grey], dark: [T.white, T.orange, T.grey] },
  cupline: { light: [T.green, T.orange], dark: [T.white, T.orange] },
  seal: { light: [T.green, T.black, T.orange], dark: [T.orange, T.white] },
};
export const DARK = new Set(["black", "darkgrey", "green", "spruce", "grey"]);

export function artUrl(site: string, design: string, dark: boolean) {
  const d = (DESIGNS as any)[design];
  return site + (dark ? d.dark : d.light);
}

export function pfHeaders(token: string, storeId?: string) {
  const h: Record<string, string> = { Authorization: `Bearer ${token}`, "Content-Type": "application/json" };
  if (storeId) h["X-PF-Store-Id"] = storeId;
  return h;
}

const variantCache = new Map<number, any[]>();
export async function variants(pfId: number) {
  if (!variantCache.has(pfId)) {
    const r = await fetch(`${PF}/products/${pfId}`);
    const j = await r.json();
    variantCache.set(pfId, j.result?.variants || []);
  }
  return variantCache.get(pfId)!;
}
const norm = (s: string) => String(s || "").toLowerCase().replace(/[^a-z0-9]/g, "");

export async function pickVariant(p: any, colour: string, size: string) {
  const vs = await variants(p.pf);
  const ukOk = (v: any) => v.availability_status?.some((a: any) => a.region === "UK" && a.status === "in_stock");
  const names = p.id === "mug" ? ["Orange"] : COLOUR_NAMES[colour] || [colour];
  let pool = vs.filter((v: any) => !v.color || names.some((n) => norm(v.color) === norm(n)));
  if (!pool.length) pool = vs.filter((v: any) => names.some((n) => norm(v.color).includes(norm(n))));
  if (p.sizes.length > 1) pool = pool.filter((v: any) => norm(v.size) === norm(size) || norm(v.size).startsWith(norm(size)));
  const v = pool.find(ukOk) || pool[0];
  if (!v) throw new Error(`No Printful variant for ${p.id} ${colour} ${size}`);
  return v.id as number;
}

// Print areas per product (from Printful's printfiles endpoint), cached per cold start.
const pfCache = new Map<number, any>();
export async function printfiles(pfId: number, h: Record<string, string>) {
  if (!pfCache.has(pfId)) {
    const r = await fetch(`${PF}/mockup-generator/printfiles/${pfId}`, { headers: h });
    const j = await r.json();
    if (!r.ok) throw new Error(`printfiles ${pfId}: ${JSON.stringify(j).slice(0, 300)}`);
    pfCache.set(pfId, j.result);
  }
  return pfCache.get(pfId);
}
export function areaFor(pfInfo: any, variantId: number, placement: string) {
  const vp = pfInfo.variant_printfiles?.find((v: any) => v.variant_id === variantId) || pfInfo.variant_printfiles?.[0];
  const id = vp?.placements?.[placement];
  const f = pfInfo.printfiles?.find((x: any) => x.printfile_id === id);
  return f ? { w: f.width, h: f.height } : { w: 1800, h: 2400 };
}

// Where each design sits, as fractions of the print area.
// maxW/maxH = the box the artwork must fit in; cx = centre across; top = from top (or "mid" to centre vertically).
export type Spot = { placement: string; maxW: number; maxH: number; cx: number; top: number | "mid"; url?: string; ratio?: number; threads?: boolean };
export function spot(p: any, design: string, colour: string, size: string, site: string): Spot & { url: string; ratio: number } {
  const dark = DARK.has(colour);
  const url = artUrl(site, design, dark);
  const ratio = (DESIGNS as any)[design].ratio;
  if (p.shape === "canvas") {
    const k = size.startsWith("12") ? "sq" : size.startsWith("16") ? "45" : "23";
    const d = design === "seal" ? "d2-seal" : "d3-soul";
    const r = k === "sq" ? 1 : k === "45" ? 0.8 : 2 / 3;
    return { placement: "default", url: `${site}/brand/canvas/${d}-${colour === "white" ? "white" : "black"}-${k}.jpg`, ratio: r, maxW: 1, maxH: 1, cx: 0.5, top: "mid" };
  }
  switch (p.shape) {
    case "cap": return { placement: "embroidery_front_large", url, ratio, maxW: 0.62, maxH: 0.9, cx: 0.5, top: "mid", threads: true };
    case "beanie": return { placement: "embroidery_front", url, ratio, maxW: 0.5, maxH: 0.9, cx: 0.5, top: "mid", threads: true };
    case "gilet": return { placement: "embroidery_chest_right", url, ratio, maxW: 0.92, maxH: 0.92, cx: 0.5, top: "mid", threads: true };
    case "mug": case "enamel": case "travel": {
      // wraparound file with the design on both sides of the mug
      const wrap: any = { mug: 2700 / 1050, enamel: 2400 / 720, travel: 2700 / 1140 };
      return { placement: "default", url: `${site}/brand/wrap/${design}-${p.shape}.png`, ratio: wrap[p.shape], maxW: 1, maxH: 1, cx: 0.5, top: "mid" };
    }
    case "tote": return { placement: "embroidery_apparel_front", url, ratio, maxW: 0.92, maxH: 0.92, cx: 0.5, top: "mid", threads: true };
    default: {
      const w = design === "seal" ? 0.46 : design === "soul" ? 0.56 : 0.5;
      return { placement: "front", url, ratio, maxW: w, maxH: 0.5, cx: 0.5, top: 0.08 };
    }
  }
}
export function position(s: { maxW: number; maxH: number; cx: number; top: number | "mid"; ratio: number }, a: { w: number; h: number }) {
  let width = s.maxW * a.w, height = width / s.ratio;
  if (height > s.maxH * a.h) { height = s.maxH * a.h; width = height * s.ratio; }
  const left = s.cx * a.w - width / 2;
  const top = s.top === "mid" ? (a.h - height) / 2 : s.top * a.h;
  return { area_width: a.w, area_height: a.h, width: Math.round(width), height: Math.round(height), top: Math.round(top), left: Math.round(left) };
}
// Printful's option name for the thread colours of each embroidery placement
export function threadKey(placement: string) {
  return ({ embroidery_front: "thread_colors", embroidery_front_large: "thread_colors_front_large", embroidery_chest_right: "thread_colors_chest_right", embroidery_apparel_front: "thread_colors_apparel" } as any)[placement] || "thread_colors";
}
export function threadsFor(design: string, colour: string) {
  return THREADS[design]?.[DARK.has(colour) ? "dark" : "light"] || [T.white];
}
