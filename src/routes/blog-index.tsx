import { data, useLoaderData, type LoaderFunctionArgs } from "react-router";
import { Blog } from "../components/Blog";
import { listPublishedEntries } from "../server/content/service";
import { articleCard } from "../server/content/presentation";
import { documentHeaders } from "../server/http/cacheHeaders";
import type { RouteSeoInput } from "../server/seo/metadata";
import { getEntryMediaMaps } from "../server/media/presentation";
import { readPublishedViewCounts } from "../server/content-views/read";
import { BLOG_POSTS_PER_PAGE, normalizeBlogPage } from "../lib/blogPresentation.mjs";
export { headers } from "../server/http/cacheHeaders";
export { meta } from "./home";

export async function loader({ request }: LoaderFunctionArgs) {
  const entries = await listPublishedEntries("article");
  const media = await getEntryMediaMaps(entries.map(entry => entry.id));
  const counts = await readPublishedViewCounts(entries.map(entry => entry.id));
  const posts = entries.map(entry => articleCard(entry, media[entry.id], counts[entry.id]));
  const search = new URL(request.url).searchParams;
  const videoOnly = search.get("format") === "video";
  const matchingCount = videoOnly ? posts.filter(post => post.videoDuration).length : posts.length;
  const page = normalizeBlogPage(search.get("page"), Math.max(1, Math.ceil(matchingCount / BLOG_POSTS_PER_PAGE)));
  const seo: RouteSeoInput = {
    pathname: "/blog/", title: "Блог",
    description: "Статьи KorDevTeam про разработку веб-сервисов, CRM, мобильных приложений, автоматизацию бизнеса, интеграции и кейсы команды.",
    indexable: !videoOnly, kind: "page",
    ...(videoOnly ? {} : { paginationPage: page }),
  };
  return data({ seo, posts }, { headers: documentHeaders });
}
export default function BlogIndex() {
  const value = useLoaderData<typeof loader>();
  return <div className="pt-20"><Blog posts={value.posts} mode="index" /></div>;
}
