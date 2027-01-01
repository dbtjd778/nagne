'use client';

import { useLocale } from "./LocaleProvider";
import Link from "./SiteLink";
import LanguageSwitcher from "./LanguageSwitcher";
import { usePathname } from "next/navigation";
import { Icon } from "./Icons";
export default function Header() {
  const {
    t,
    path,
    locale
  } = useLocale();
  const pathname=usePathname()
  const rankPath=path("/rankings/")
  return <header className="header">
    <div className="wrap header-inner">
      <Link href={path("/")} className="wordmark" aria-label={t("사이트 맛집 홈")}><Icon name="compass" size={29} /><span>{t("사이트 맛집")}<span className="brand-dot">.</span></span></Link>
      <nav aria-label={t("주 메뉴")}>
        <Link href={path("/#explore")}>{t("지구본 탐방")}</Link>
        <Link href={path("/#directory")}>{t("전체 사이트")}</Link>
        <Link href={path("/c/gl-games/")}>{t("웹게임")}</Link>
        <Link className="rank-nav" href={rankPath} aria-current={pathname===rankPath?'page':undefined}>{{ko:'방문 순위',en:'Rankings',ja:'訪問ランキング',zh:'访问排行'}[locale]}</Link>
        <Link href={path("/guides/")}>{t("탐방 가이드")}</Link>
        <Link href={path("/about/")}>{t("소개")}</Link>
      </nav>
      <LanguageSwitcher />
      <Link className="header-contact" href={path("/contact/")}>{t("사이트 제보")}<Icon name="arrow" size={14} /></Link>
    </div>
  </header>;
}
