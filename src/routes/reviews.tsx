import { data } from "react-router";
import { ReviewsPage } from "../pages/ReviewsPage";
import type { RouteSeoInput } from "../server/seo/metadata";
import { documentHeaders } from "../server/http/cacheHeaders";
export { headers } from "../server/http/cacheHeaders";
export { meta } from "./home";

export const reviewsSeo: RouteSeoInput = {
  pathname: "/reviews/",
  title: "Отзывы клиентов о разработке и работе с командой",
  description: "Отзывы о работе KorDevTeam: разработка сайтов, качество работы, общение, сроки и доработки. Тексты сообщений и скриншоты переписки заказчиков.",
  kind: "page",
  indexable: true,
  breadcrumbs: [{ name: "Главная", pathname: "/" }, { name: "Отзывы", pathname: "/reviews/" }],
};

export function loader() { return data({ seo: reviewsSeo }, { headers: documentHeaders }); }
export default ReviewsPage;
