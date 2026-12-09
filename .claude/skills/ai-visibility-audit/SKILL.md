---
name: ai-visibility-audit
description: Monthly AI-visibility (GEO) audit for amanahvacations.com — checks whether ChatGPT, Perplexity, Gemini, Copilot and Google's AI answers can read, trust and recommend Amanah Vacations, counts visitors sent by AI assistants, and writes Maher a short plain-language report with the next 3 actions. Use this whenever Maher asks about AI visibility, GEO, "are we showing up in ChatGPT / AI", AI search, llms.txt, Bing indexing, or wants the monthly visibility check — even if he doesn't say "audit".
---

# AI visibility audit — Amanah Vacations

Goal: find out, once a month, whether AI assistants (ChatGPT search, Perplexity, Gemini / Google AI Overviews, Copilot, Claude) **can read** the site, **know** Amanah, and **send visitors** — then say what to do next. Maher is a business owner, not a developer: the report is plain language, short, and ends with actions he can approve.

Work through the four checks in order, then write the report. Don't fix anything during the audit — list fixes as proposals; Maher approves changes and deploys (never push without his OK).

## 1. Can AI assistants read the site? (technical)

Check the LIVE site (https://amanahvacations.com), not just the code:

- `/robots.txt` — AI crawlers must NOT be blocked: GPTBot, OAI-SearchBot, ChatGPT-User, PerplexityBot, ClaudeBot, Claude-SearchBot, Google-Extended, Bingbot, Applebot. Only /admin, /checkout, /cart, /thank-you, /account, /login are disallowed on purpose. Maher's rule: never block ChatGPT bots or TutCasa server calls.
- `/llms.txt` — returns 200, lists every tour, package, park and blog article (it's generated from the live catalogue by `src/app/llms.txt/route.ts`; a missing item means the catalogue or blog registry `src/lib/blog.ts` is missing it).
- `/sitemap.xml` — includes every tour, package, park, blog article in all 4 languages.
- IndexNow key file `/fc78bba3f56444509baa5f4273a06bfb.txt` returns 200. If pages changed this month and weren't submitted, propose running `node --experimental-strip-types scripts/indexnow.mts` (Bing feeds ChatGPT search and Copilot).
- Spot-check 3 detail pages (one tour, one package, one park): the page source contains JSON-LD (TravelAgency, Product/Offer, FAQPage, BreadcrumbList) and the content is in the HTML (server-rendered), not loaded by JavaScript only.
- Wording rule: nothing may say Amanah or its tours are "halal certified" / "100% halal" — only "halal-friendly" (the /halal page's dining wording is Maher's deliberate exception). Flag any new occurrence.

## 2. Do AI assistants know and recommend Amanah? (the questions)

Run each question below with WebSearch (it reflects what AI search engines retrieve) and, when available, the in-app browser on perplexity.ai / bing.com (Copilot answers). For each, record: is amanahvacations.com **cited**, is Amanah **mentioned**, and **who is recommended instead** (competitors are useful signal).

Target questions (from Maher's SEO goals — add new tours/articles as they launch):
1. halal-friendly tours Playa del Carmen
2. halal vacation Mexico for a Muslim family
3. Muslim travel Riviera Maya / where to pray in Playa del Carmen
4. private Chichén Itzá tour from Playa del Carmen
5. private Tulum ruins and cenotes tour
6. Akumal sea turtles private tour
7. Xcaret vs Xel-Há vs Xplor — which park for a family
8. private airport transfer Cancún to Playa del Carmen
9. honeymoon package Riviera Maya (private, alcohol-free)
10. best private tour operator in Playa del Carmen for families with toddlers

Don't overstate: a single search run is a snapshot, answers vary by user and day. Report trends month over month, not one-off wins.

## 3. Are AI assistants sending visitors? (numbers)

Query the `visits` table in the Amanah Supabase project (ref `rokrdabaujexuzcaiaum`, read-only SQL). AI sources are detected by `aiSourceOf()` in `src/app/(admin)/admin/dashboard-data.ts` (referrer or `utm_source=` tag). Report:
- AI-assistant visits this month vs last month, by assistant (ChatGPT, Perplexity, Gemini, Copilot…)
- which pages they landed on (top 5)
- for scale: Google and Bing visits in the same period
- Bing Webmaster Tools (amanahvacations@gmail.com, Chrome) → **AI Performance** report: how often Copilot / Bing AI answers cited the site, and for which pages. Also glance at Sitemaps (errors) and Search Performance.

The admin dashboard shows the same AI number ("Sent by AI assistants"), so the report and the dashboard must agree.

## 4. What do other sites say about Amanah? (trust)

AI assistants trust third-party mentions more than our own pages. Check (WebSearch): Google Business Profile reviews (count + rating), TripAdvisor listing, halal travel directories (HalalTrip, Zabihah, HalalSpy), Reddit threads about Muslim/family travel in Riviera Maya. Note new mentions and gaps. Never suggest fake reviews. Google reviews are Maher's own job: report the count and rating as plain numbers only — never nudge him to collect reviews and never put reviews in the "Next 3 actions".

## Report format

Write it for Maher in plain words, at most one screen. Use this structure:

```
# AI visibility — <Month YYYY>

**In one line:** <the single most important finding>

**AI visitors:** <N> this month (<+/-> vs last month) — ChatGPT <n>, Perplexity <n>, …  · Top landing pages: …

**Questions where we appear:** <x of 10> (last month <y>)
- ✅ <question> — cited / mentioned
- ❌ <question> — they recommend <competitor> instead

**Technical:** ✅ all good / ⚠ <problem in plain words>

**Reputation:** <Google reviews: N, rating X — numbers only> · <new mentions, directory gaps>

**Next 3 actions** (I'll do the website ones once you OK them):
1. …
2. …
3. …
```

Save the report as `docs/seo/ai-visibility/<YYYY-MM>.md` so next month can compare against it, and read last month's file first if it exists.
