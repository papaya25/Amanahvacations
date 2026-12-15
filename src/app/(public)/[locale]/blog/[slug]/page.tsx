import { notFound } from "next/navigation";
import BlogArticle from "@/components/BlogArticle";
import { ARTICLES } from "@/lib/blog-articles";
import { blogPath } from "@/lib/blog";
import { localizeMetadata } from "@/lib/i18n/metadata";
import { isLocale, localizeHref } from "@/lib/i18n/config";
import { pageAlternates } from "@/lib/seo";

type Props = { params: Promise<{ slug: string; locale: string }> };

export const generateStaticParams = () => ARTICLES.map((a) => ({ slug: a.slug }));
export const dynamicParams = false;

export async function generateMetadata({ params }: Props) {
  const { slug, locale } = await params;
  const a = ARTICLES.find((x) => x.slug === slug);
  if (!a) return {};
  const path = blogPath(a.slug);
  return localizeMetadata(locale, {
    title: a.metaTitle,
    description: a.description,
    keywords: a.keywords,
    alternates: pageAlternates(locale, path),
    openGraph: {
      type: "article",
      title: a.title,
      description: a.excerpt,
      url: localizeHref(path, isLocale(locale) ? locale : "en"),
      images: [a.hero],
    },
  });
}

export default async function Page({ params }: Props) {
  const { slug, locale } = await params;
  const a = ARTICLES.find((x) => x.slug === slug);
  if (!a) notFound();
  return <BlogArticle article={a} locale={isLocale(locale) ? locale : "en"} />;
}
