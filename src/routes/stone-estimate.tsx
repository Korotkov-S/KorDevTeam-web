import { data } from "react-router";
import { StoneEstimatePage } from "../pages/StoneEstimatePage";
import { stoneEstimatePath } from "../lib/stoneEstimate";
import { documentHeaders } from "../server/http/cacheHeaders";
import type { RouteSeoInput } from "../server/seo/metadata";
export { headers } from "../server/http/cacheHeaders";
export { meta } from "./home";

const seo: RouteSeoInput = {
  pathname: stoneEstimatePath,
  title: "Калькулятор изделий из камня: пример сметы",
  description: "Рассчитайте демонстрационную смету столешницы по размерам, обработке кромки и вырезам. Посмотрите на составляющие расчёта на примере KorDevTeam.",
  kind: "page",
  indexable: true,
  breadcrumbs: [
    { name: "Главная", pathname: "/" },
    { name: "Разработка калькуляторов", pathname: "/services/calculator-development/" },
    { name: "Пример сметы", pathname: stoneEstimatePath },
  ],
};

export function loader() {
  return data({ seo }, { headers: documentHeaders });
}
export default StoneEstimatePage;
