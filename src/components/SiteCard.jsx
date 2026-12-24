'use client';

import { useLocale } from "./LocaleProvider";
import { useState } from "react";
import { Icon } from "./Icons";
import { useBookmarks } from "./Bookmarks";
import { countryName, hasCountry } from "../lib/world";
export const siteHref = site => /^https?:\/\//.test(site.url) ? site.url : `https://${site.url}`;
export function SiteLogo({
  site
}) {
  const {
    t,
    path,
    locale
  } = useLocale();
  const [failed, setFailed] = useState(false);
  return <span className="site-logo" aria-hidden="true">
    {site.icon && !failed ? <img src={site.icon} alt="" width="28" height="28" loading="lazy" decoding="async" onError={() => setFailed(true)} /> : <span className="logo-initial">{site.name.slice(0, 1)}</span>}
  </span>;
}
export default function SiteCard({
  site,
  anchor,
  featured = false
}) {
  const {
    t,
    path,
    locale
  } = useLocale();
  const {
    saved: bookmarks,
    toggleSave
  } = useBookmarks();
  const saved = bookmarks.includes(site.url);
  return <article id={anchor} tabIndex={anchor ? -1 : undefined} className={`site-card ${featured ? "site-card-featured" : ""}`}>
    <div className="site-card-head">
      <a href={path(siteHref(site))} target="_blank" rel="noopener noreferrer" className="site-title-link" aria-label={t("{0} — 새 탭에서 열기", {
        "0": site.name
      })}><SiteLogo site={site} /><h3>{site.name}</h3><Icon name="arrow" size={16} /></a>
      <button className={`save-button ${saved ? "is-saved" : ""}`} onClick={() => toggleSave(site.url)} title={saved ? t("저장 취소") : t("사이트 저장")} aria-label={`${site.name} ${saved ? t("저장 취소") : t("저장")}`} aria-pressed={saved}><Icon name="bookmark" size={18} /></button>
    </div>
    <p className="site-desc">{site.desc}</p>
    <div className="site-card-bottom">
      <span className="site-category">{site.gameGenre || site.categoryName || t("웹사이트")}</span>
      {hasCountry(site.countryCode) && <span className="site-region">{countryName(site.countryCode, locale)}</span>}
    </div>
  </article>;
}
