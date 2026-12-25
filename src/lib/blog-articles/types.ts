/* A blog article as plain data. Rendered by src/components/BlogArticle.tsx at
   /blog/<slug>. English source text; translated per locale. In any text,
   [label](/path) or [label](https://…) becomes a link. */

export type Place = { name: string; address?: string; desc: string };

export type Block =
  | { p: string }
  | { list: string[] }
  | { table: { head: string[]; rows: string[][] } }
  | { places: Place[] }
  | { img: string; alt: string }
  /** Photo row. Licensed photos need the credit shown: "[Author](source), [CC BY 4.0](license)". */
  | { gallery: { img: string; name: string; credit?: string }[] }
  | { h3: string };

export type Section = { id: string; title: string; blocks: Block[] };

export type Article = {
  slug: string;
  category: string;
  /** H1 and blog-card title. */
  title: string;
  /** <title> tag (keyword-led). */
  metaTitle: string;
  description: string;
  excerpt: string;
  keywords: string[];
  eyebrow: string;
  subtitle: string;
  hero: string;
  heroAlt: string;
  published: string;
  updated: string;
  intro: string[];
  sections: Section[];
  faqs: { q: string; a: string }[];
  cta: { title: string; text: string; buttons: { label: string; href: string }[] };
};
