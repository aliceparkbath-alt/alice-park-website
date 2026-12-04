// /api/mockup-admin: builds real Printful photo mockups of our products with our artwork on,
// and saves them to Netlify Blobs (served at /m/...). Only creates mockups for catalogue products
// and our own artwork, so there's nothing here worth abusing. Temporary admin tool.
import type { Config } from "@netlify/functions";
import { getStore } from "@netlify/blobs";
import { PRODUCTS } from "../../shop/catalogue.mjs";
import { PF, pickVariant, printfiles, areaFor, spot, position, threadsFor, threadKey, pfHeaders, DARK } from "../lib/printful.mts";

const json = (o: any, status = 200) => new Response(JSON.stringify(o, null, 1), { status, headers: { "content-type": "application/json", "cache-control": "no-store" } });

export default async (req: Request) => {
  const token = Netlify.env.get("PRINTFUL_TOKEN");
  if (!token) return json({ error: "PRINTFUL_TOKEN not set" }, 503);
  const H = pfHeaders(token, Netlify.env.get("PRINTFUL_STORE_ID"));
  const u = new URL(req.url), q = (k: string) => u.searchParams.get(k);
  const site = Netlify.env.get("SITE_URL") || u.origin;
  const store = getStore({ name: "mockups", consistency: "strong" });
  const a = q("a");

  if (a === "manifest") return json((await store.get("manifest", { type: "json" })) || {});

  const p: any = PRODUCTS.find((x: any) => x.id === q("p"));
  if (a !== "task" && !p) return json({ error: "unknown product" }, 400);

  try {
    if (a === "info") {
      const info = await printfiles(p.pf, H);
      const vs: any = {};
      for (const c of p.colours) vs[c] = await pickVariant(p, c, midSize(p)).catch((e: any) => String(e));
      return json({ product: p.id, pf: p.pf, variants: vs, placements: info.available_placements, option_groups: info.option_groups, options: info.options, printfiles: info.printfiles });
    }

    if (a === "create") {
      const d = q("d")!;
      if (!p.designs.includes(d)) return json({ error: "design not offered on this product" }, 400);
      const colours = (q("c") || p.colours.join(",")).split(",").filter((c: string) => p.colours.includes(c));
      const size = q("s") || midSize(p);
      const info = await printfiles(p.pf, H);
      // dark and light colours use different artwork, so they're separate tasks
      const groups = new Map<string, string[]>();
      for (const c of colours) {
        const key = p.shape === "canvas" ? c : DARK.has(c) ? "dark" : "light";
        groups.set(key, [...(groups.get(key) || []), c]);
      }
      const out = [];
      for (const cs of groups.values()) {
        const byVariant: Record<number, string> = {};
        for (const c of cs) byVariant[await pickVariant(p, c, size)] = c;
        const vids = Object.keys(byVariant).map(Number);
        const sp: any = spot(p, d, cs[0], size, site);
        for (const k of ["maxW", "maxH", "cx", "top"]) if (q(k)) sp[k] = q(k) === "mid" ? "mid" : Number(q(k));
        const pos = position(sp, areaFor(info, vids[0], sp.placement));
        const body: any = { variant_ids: vids, format: "jpg", width: 1200, files: [{ placement: sp.placement, image_url: sp.url, position: pos }] };
        if (q("og")) body.option_groups = q("og")!.split("|");
        if (q("opt")) body.options = q("opt")!.split("|");
        if (sp.threads) body.product_options = { [threadKey(sp.placement)]: threadsFor(d, cs[0]) };
        if (q("raw")) Object.assign(body, JSON.parse(q("raw")!));
        const r = await fetch(`${PF}/mockup-generator/create-task/${p.pf}`, { method: "POST", headers: H, body: JSON.stringify(body) });
        const j = await r.json();
        if (!r.ok) { out.push({ colours: cs, error: j, body }); continue; }
        const tk = j.result.task_key;
        await store.setJSON(`tasks/${tk}`, { p: p.id, d, byVariant, saved: 0 });
        out.push({ colours: cs, task: tk, body });
      }
      return json(out);
    }

    if (a === "task") {
      const tk = q("k")!;
      const meta: any = await store.get(`tasks/${tk}`, { type: "json" });
      if (!meta) return json({ error: "unknown task" }, 404);
      const r = await fetch(`${PF}/mockup-generator/task?task_key=${encodeURIComponent(tk)}`, { headers: H });
      const j = await r.json();
      const res = j.result || {};
      if (res.status !== "completed") return json({ status: res.status, error: res.error || j.error });
      // flatten into one list of images per colour: main mockup first, then extras
      const items: { colour: string; url: string; title: string }[] = [];
      const maxExtra = Number(q("extra") || 6);
      for (const m of res.mockups || []) for (const vid of m.variant_ids) {
        const colour = meta.byVariant[vid];
        if (!colour) continue;
        items.push({ colour, url: m.mockup_url, title: m.placement });
        for (const e of (m.extra || []).filter((e: any) => !/back/i.test(e.option || e.title || "")).slice(0, maxExtra)) items.push({ colour, url: e.url, title: [e.option_group, e.title || e.option].filter(Boolean).join(" · ") });
      }
      const manifest: any = (await store.get("manifest", { type: "json" })) || {};
      const start = Date.now();
      let i = meta.saved;
      for (; i < items.length && Date.now() - start < 7000; i++) {
        const it = items[i];
        const img = await fetch(it.url);
        const buf = await img.arrayBuffer();
        const list = (((manifest[meta.p] ||= {})[meta.d] ||= {})[it.colour] ||= []);
        const n = list.length;
        const key = `${meta.p}/${meta.d}/${it.colour}/${n}.jpg`;
        await store.set(key, buf);
        list.push({ src: `/m/${key}`, title: it.title });
      }
      meta.saved = i;
      await store.setJSON(`tasks/${tk}`, meta);
      await store.setJSON("manifest", manifest);
      return json({ status: "completed", saved: i, total: items.length, more: i < items.length, titles: items.map((x) => `${x.colour}: ${x.title}`) });
    }

    if (a === "reset") {
      // clear saved images for one product+design (to redo them)
      const d = q("d")!;
      const manifest: any = (await store.get("manifest", { type: "json" })) || {};
      if (manifest[p.id]) delete manifest[p.id][d];
      await store.setJSON("manifest", manifest);
      return json({ ok: true });
    }
    if (a === "pick") {
      // choose which saved image shows first for a product/design/colour: &i=index
      const d = q("d")!, c = q("c")!, i = Number(q("i"));
      const manifest: any = (await store.get("manifest", { type: "json" })) || {};
      const list = manifest[p.id]?.[d]?.[c];
      if (!list || !list[i]) return json({ error: "nothing there" }, 404);
      list.unshift(...list.splice(i, 1));
      await store.setJSON("manifest", manifest);
      return json({ ok: true, first: list[0] });
    }
    return json({ error: "unknown action" }, 400);
  } catch (e) {
    return json({ error: String(e) }, 500);
  }
};

function midSize(p: any) {
  if (p.sizes.includes("M")) return "M";
  if (p.shape === "canvas") return p.sizes[1];
  return p.sizes[Math.floor((p.sizes.length - 1) / 2)];
}

export const config: Config = { path: "/api/mockup-admin" };
