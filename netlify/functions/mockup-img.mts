// Serves the saved product photo mockups (and their manifest) from Netlify Blobs at /m/...
import type { Config } from "@netlify/functions";
import { getStore } from "@netlify/blobs";

export default async (req: Request) => {
  const key = decodeURIComponent(new URL(req.url).pathname.replace(/^\/m\//, ""));
  const store = getStore("mockups");
  if (key === "manifest.json") {
    const m = (await store.get("manifest", { type: "json" })) || {};
    return new Response(JSON.stringify(m), { headers: { "content-type": "application/json", "cache-control": "public, max-age=300" } });
  }
  if (!/^[a-z0-9-]+\/[a-z0-9-]+\/[a-z0-9-]+\/\d+\.jpg$/.test(key)) return new Response("Not found", { status: 404 });
  const buf = await store.get(key, { type: "arrayBuffer" });
  if (!buf) return new Response("Not found", { status: 404 });
  return new Response(buf, { headers: { "content-type": "image/jpeg", "cache-control": "public, max-age=31536000, immutable" } });
};

export const config: Config = { path: "/m/*" };
