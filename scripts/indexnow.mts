/* Tell Bing (and the other IndexNow engines — Bing feeds ChatGPT search and
   Copilot) that pages changed, so they re-read them now instead of in weeks.
   Run AFTER a deploy is live (the key file must be reachable):
     node --experimental-strip-types scripts/indexnow.mts            → every URL in the live sitemap
     node --experimental-strip-types scripts/indexnow.mts /blog/x …  → only those paths (all languages)
   The key is public by design: it's the file public/<key>.txt. */

const HOST = "amanahvacations.com";
const KEY = "fc78bba3f56444509baa5f4273a06bfb";
const LOCALES = ["", "/fr", "/es", "/ar"];

const paths = process.argv.slice(2);
let urls: string[];
if (paths.length) {
  urls = paths.flatMap((p) => LOCALES.map((l) => `https://${HOST}${l}${p === "/" && l ? "" : p}`));
} else {
  const xml = await (await fetch(`https://${HOST}/sitemap.xml`)).text();
  urls = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
}
if (!urls.length) throw new Error("No URLs to submit.");

const res = await fetch("https://api.indexnow.org/indexnow", {
  method: "POST",
  headers: { "content-type": "application/json; charset=utf-8" },
  body: JSON.stringify({ host: HOST, key: KEY, keyLocation: `https://${HOST}/${KEY}.txt`, urlList: urls.slice(0, 10000) }),
});
// 200 = accepted, 202 = accepted (key check pending); anything else is a problem.
console.log(`IndexNow: ${res.status} ${res.statusText} — ${urls.length} URLs`);
if (res.status >= 300) console.log(await res.text());
