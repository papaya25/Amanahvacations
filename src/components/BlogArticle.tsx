import Image from "next/image";
import Link from "next/link";
import JsonLd from "@/components/JsonLd";
import Faq from "@/components/Faq";
import { translateMany } from "@/lib/i18n/translate";
import { localizeHref, type Locale } from "@/lib/i18n/config";
import { SITE_URL, breadcrumbSchema, faqSchema } from "@/lib/seo";
import { blogPath } from "@/lib/blog";
import type { Article, Block } from "@/lib/blog-articles/types";

/* Shared layout for data-driven blog articles — same look as the Muslim guide
   (hero, drop-cap intro, sticky "In this article" list, FAQ, dark CTA). */

const LABELS = ["By Amanah Vacations, Playa del Carmen", "Updated", "In this article", "Good to know", "Your questions answered", "Get directions →"];
const LINK = /\[([^\]]+)\]\(((?:\/|https?:\/\/)[^)\s]*)\)/g;
const maps = (q: string) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}`;
const linkCls = "font-semibold text-forest underline underline-offset-2 hover:text-terracotta";

export default async function BlogArticle({ article: a, locale }: { article: Article; locale: Locale }) {
  const L = (href: string) => localizeHref(href, locale);

  // Flatten every English string, translate in one call, read back in order.
  const src: string[] = [];
  const put = (s: string) => (src.push(s), src.length - 1);
  const ids = {
    labels: LABELS.map(put),
    head: [a.eyebrow, a.title, a.subtitle, a.heroAlt].map(put),
    intro: a.intro.map(put),
    sections: a.sections.map((s) => ({ title: put(s.title), blocks: s.blocks.map(blockIds) })),
    faqQ: a.faqs.map((f) => put(f.q)),
    faqA: a.faqs.map((f) => put(f.a)),
    cta: { title: put(a.cta.title), text: put(a.cta.text), buttons: a.cta.buttons.map((b) => put(b.label)) },
  };
  function blockIds(b: Block) {
    if ("p" in b) return put(b.p);
    if ("h3" in b) return put(b.h3);
    if ("list" in b) return b.list.map(put);
    if ("table" in b) return { head: b.table.head.map(put), rows: b.table.rows.map((r) => r.map(put)) };
    if ("places" in b) return b.places.map((pl) => put(pl.desc));
    if ("gallery" in b) return -1; // names and credits stay as written
    return put(b.alt);
  }
  const tr = await translateMany(src, locale);
  const T = (i: number) => tr[i];
  const [byline, labelUpdated, labelToc, , faqHeading, labelDirections] = ids.labels.map(T);
  const [eyebrow, h1, subtitle, heroAlt] = ids.head.map(T);

  const rich = (text: string) => {
    const parts = text.split(LINK); // [text, label, href, ...]
    return parts.map((part, i) => {
      if (i % 3 === 2) return null;
      if (i % 3 === 0) return part;
      const href = parts[i + 1];
      return href.startsWith("/") ? (
        <Link key={i} href={L(href)} className={linkCls}>
          {part}
        </Link>
      ) : (
        <a key={i} href={href} target="_blank" rel="noopener noreferrer" className={linkCls}>
          {part}
        </a>
      );
    });
  };

  const path = blogPath(a.slug);
  const url = `${SITE_URL}${L(path)}`;
  const date = new Date(a.updated).toLocaleDateString(locale, { year: "numeric", month: "long", day: "numeric", timeZone: "UTC" });
  const plain = (s: string) => s.replace(LINK, "$1");

  const h2 = "font-serif text-[clamp(28px,3vw,40px)] font-semibold leading-[1.08] tracking-[-0.5px] text-ink";
  const prose = "space-y-5 text-[clamp(15px,1.1vw,17px)] leading-[1.9] text-ink/80";
  const section = "scroll-mt-28 border-t border-sand pt-[clamp(40px,5vw,64px)] mt-[clamp(40px,5vw,64px)]";

  const renderBlock = (b: Block, id: ReturnType<typeof blockIds>, key: number) => {
    if ("p" in b) return <p key={key}>{rich(T(id as number))}</p>;
    if ("h3" in b)
      return (
        <h3 key={key} className="!mt-10 font-serif text-[clamp(22px,2vw,27px)] font-semibold text-ink">
          {T(id as number)}
        </h3>
      );
    if ("list" in b)
      return (
        <ul key={key} className="space-y-2.5 pl-1">
          {(id as number[]).map((i) => (
            <li key={i} className="flex gap-3">
              <span aria-hidden className="mt-[0.75em] h-[6px] w-[6px] shrink-0 rounded-full bg-terracotta" />
              <span>{rich(T(i))}</span>
            </li>
          ))}
        </ul>
      );
    if ("table" in b) {
      const t = id as { head: number[]; rows: number[][] };
      return (
        <div key={key} className="overflow-x-auto rounded-[16px] border border-sand bg-white">
          <table className={`w-full text-left text-[14.5px] leading-[1.6] ${t.head.length > 3 ? "min-w-[520px]" : ""}`}>
            <thead className="bg-sand/40 text-[11px] font-semibold uppercase tracking-[1.5px] text-forest">
              <tr>
                {t.head.map((i) => (
                  <th key={i} scope="col" className="px-2.5 py-3 sm:px-4">
                    {T(i)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {t.rows.map((r, ri) => (
                <tr key={ri} className="border-t border-sand align-top">
                  {r.map((i, ci) =>
                    ci === 0 ? (
                      <th key={i} scope="row" className="px-2.5 py-3 sm:px-4 font-semibold text-ink">
                        {rich(T(i))}
                      </th>
                    ) : (
                      <td key={i} className="px-2.5 py-3 sm:px-4 text-ink/80">
                        {rich(T(i))}
                      </td>
                    ),
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
    }
    if ("places" in b)
      return (
        <ol key={key} className="space-y-4">
          {b.places.map((pl, pi) => (
            <li key={pl.name} className="rounded-[16px] border border-sand bg-white px-5 py-4">
              <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                <h4 className="font-serif text-[20px] font-semibold text-ink">{pl.name}</h4>
                <a
                  href={maps(`${pl.name} ${pl.address || "Playa del Carmen"}`)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[13px] font-semibold text-forest underline underline-offset-2 hover:text-terracotta"
                >
                  {labelDirections}
                </a>
              </div>
              {pl.address && <p className="mt-0.5 text-[13.5px] text-sage">{pl.address}</p>}
              <p className="mt-2 text-[15px] leading-[1.75] text-ink/80">{rich(T((id as number[])[pi]))}</p>
            </li>
          ))}
        </ol>
      );
    if ("gallery" in b)
      return (
        <div key={key} className="!mt-8 grid gap-5 sm:grid-cols-3">
          {b.gallery.map((g) => (
            <figure key={g.img}>
              <div className="relative aspect-[4/3] overflow-hidden rounded-[16px]">
                <Image src={g.img} alt={g.name} fill unoptimized sizes="(max-width: 640px) 100vw, 280px" className="object-cover" />
              </div>
              <figcaption className="mt-2.5 text-[15px] font-semibold leading-[1.4] text-ink">
                {g.name}
                {g.credit && <span className="mt-0.5 block text-[12px] font-normal text-ink/70">© {rich(g.credit)}</span>}
              </figcaption>
            </figure>
          ))}
        </div>
      );
    return (
      <figure key={key} className="relative !mt-8 aspect-[16/8] overflow-hidden rounded-[20px]">
        <Image src={b.img} alt={T(id as number)} fill unoptimized sizes="(max-width: 1024px) 100vw, 720px" className="object-cover" />
      </figure>
    );
  };

  return (
    <main className="bg-cream">
      <JsonLd
        data={[
          {
            "@context": "https://schema.org",
            "@type": "BlogPosting",
            headline: a.title,
            description: a.description,
            inLanguage: locale,
            image: `${SITE_URL}${a.hero}`,
            datePublished: a.published,
            dateModified: a.updated,
            mainEntityOfPage: url,
            author: { "@id": `${SITE_URL}/#organization` },
            publisher: { "@id": `${SITE_URL}/#organization` },
          },
          breadcrumbSchema([
            { name: "Home", path: "/" },
            { name: "Blog", path: "/blog" },
            { name: a.title, path },
          ]),
          faqSchema(a.faqs.map((f) => ({ q: f.q, a: plain(f.a) }))),
        ]}
      />

      {/* Hero */}
      <section className="relative flex min-h-[56vh] items-end overflow-hidden md:min-h-[66vh]">
        <Image src={a.hero} alt={heroAlt} unoptimized fill priority sizes="100vw" className="object-cover" />
        <div
          aria-hidden
          className="absolute inset-0"
          style={{ background: "linear-gradient(to top, rgba(10,26,16,0.88) 0%, rgba(10,26,16,0.6) 50%, rgba(10,26,16,0) 90%)" }}
        />
        <div className="relative z-10 mx-auto w-full max-w-[1100px] px-5 pb-[clamp(32px,5vw,64px)] pt-24 lg:px-8">
          <div className="mb-3 flex items-center gap-2.5 text-[10.5px] font-semibold uppercase tracking-[3px] text-gold">
            <span aria-hidden className="h-[1.5px] w-[26px] bg-gold" />
            {eyebrow}
          </div>
          <h1 className="max-w-[860px] font-serif text-[clamp(36px,5vw,66px)] font-semibold leading-[1.02] tracking-[-1px] text-white">{h1}</h1>
          <p className="mt-4 max-w-[640px] font-serif text-[clamp(18px,1.7vw,23px)] italic leading-[1.4] text-white/85">{subtitle}</p>
        </div>
      </section>

      <div className="mx-auto grid max-w-[1100px] gap-[clamp(32px,4vw,64px)] px-5 py-[clamp(44px,6vw,88px)] lg:grid-cols-[1fr_240px] lg:px-8">
        <article className="min-w-0 max-w-[720px]">
          <p className="mb-8 text-[11.5px] font-semibold uppercase tracking-[2px] text-sage">
            {byline} · {labelUpdated} <time dateTime={a.updated}>{date}</time>
          </p>

          <div className={prose}>
            <p className="font-serif text-[clamp(20px,1.8vw,25px)] leading-[1.55] text-ink first-letter:float-left first-letter:mr-2 first-letter:font-serif first-letter:text-[3.4em] first-letter:leading-[0.85] first-letter:text-terracotta">
              {rich(T(ids.intro[0]))}
            </p>
            {ids.intro.slice(1).map((i) => (
              <p key={i}>{rich(T(i))}</p>
            ))}
          </div>

          {a.sections.map((s, si) => (
            <section key={s.id} id={s.id} className={section}>
              <h2 className={h2}>{T(ids.sections[si].title)}</h2>
              <div className={`mt-6 ${prose}`}>{s.blocks.map((b, bi) => renderBlock(b, ids.sections[si].blocks[bi], bi))}</div>
            </section>
          ))}

          <section className="mt-[clamp(40px,5vw,64px)]">
            <div className="rounded-[24px] bg-night px-[clamp(22px,3vw,44px)] py-[clamp(30px,4vw,48px)]">
              <h2 className="font-serif text-[clamp(26px,2.8vw,36px)] font-semibold text-white">{T(ids.cta.title)}</h2>
              <p className="mt-4 text-[15px] leading-[1.85] text-white/75">{T(ids.cta.text)}</p>
              <div className="mt-6 flex flex-col gap-3 sm:flex-row">
                {a.cta.buttons.map((b, i) => (
                  <Link
                    key={b.href}
                    href={L(b.href)}
                    className={
                      i === 0
                        ? "rounded-full bg-gradient-to-br from-terracotta to-gold px-7 py-3 text-center text-[14px] font-semibold text-white transition hover:-translate-y-0.5"
                        : "rounded-full border-[1.5px] border-white/40 px-6 py-3 text-center text-[14px] font-medium text-white transition hover:border-white hover:bg-white hover:text-ink"
                    }
                  >
                    {T(ids.cta.buttons[i])}
                  </Link>
                ))}
              </div>
            </div>
          </section>
        </article>

        <aside className="hidden lg:block">
          <nav aria-label={labelToc} className="sticky top-[108px] border-l border-sand pl-5">
            <div className="mb-3 text-[10.5px] font-semibold uppercase tracking-[2.5px] text-terracotta">{labelToc}</div>
            <ol className="space-y-2.5 text-[14px] leading-snug">
              {a.sections.map((s, si) => (
                <li key={s.id}>
                  <a href={`#${s.id}`} className="text-ink/70 transition hover:text-forest">
                    {T(ids.sections[si].title)}
                  </a>
                </li>
              ))}
            </ol>
          </nav>
        </aside>
      </div>

      <Faq items={a.faqs.map((_, i) => ({ q: T(ids.faqQ[i]), a: T(ids.faqA[i]) }))} heading={faqHeading} eyebrow={T(ids.labels[3])} />
    </main>
  );
}
