import type { Article } from "./types";
import { parks } from "./parks";
import { kids } from "./kids";
import { food } from "./food";
import { honeymoon } from "./honeymoon";
import { sargassum } from "./sargassum";
import { vip } from "./vip";
import { beaches } from "./beaches";
import { downtown } from "./downtown";
import { sports } from "./sports";
import { stay } from "./stay";
import { coba } from "./coba";

/** Data-driven blog articles, rendered at /blog/<slug>. */
export const ARTICLES: Article[] = [coba, stay, beaches, downtown, sports, parks, kids, food, honeymoon, sargassum, vip];
