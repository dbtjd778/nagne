import { languageTags } from "../../../i18n/routing";
import { getLocaleData } from "../../../i18n/server";
import { localizedPath } from "../../../i18n/routing";
import Link from "../../../components/SiteLink";
import { notFound } from "next/navigation";
import { guides } from "../../../data/guides";
import { allSites } from "../../../data/sites";
import PageHeading from "../../../components/PageHeading";
import AffiliateProducts, { AffiliateDisclosure } from "../../../components/AffiliateProducts";
import { Icon } from "../../../components/Icons";
import { JsonLd, canonical, pageMetadata } from "../../../lib/metadata";
import { originalPublishedAt, guideUpdatedAt, localizedContentDate } from "../../../data/content-dates";
import { GuideComparison, GuideEvidence } from "../../../components/GuideEvidence";
import { editorialLabels, localizeEditorial } from "../../../data/guide-notes";
export const dynamicParams = false;
export function generateStaticParams() {
  return guides.map(g => ({
    slug: g.slug
  }));
}
export async function generateMetadata({
  params,
  locale = "ko"
}) {
  const {
    t,
    guides,
    sites: allSites
  } = await getLocaleData(locale);
  const path = href => localizedPath(href, locale);
  const {
    slug
  } = await params;
  const g = guides.find(g => g.slug === slug);
  return g ? pageMetadata(t("{0} - 사이트 맛집", {
    "0": g.title
  }), g.description, `/guide/${slug}`, locale) : {};
}
const nextSteps = {
  'virtual-travel': ['여행지의 분위기를 한 장에 담으려면', '낯선 도시의 사진을 공유하기 전에 사용 조건을 확인하세요. 직접 찍은 사진으로 엽서를 만든다면 글자를 얹을 자리를 먼저 정하고 색과 글꼴을 고르세요.', 'design-toolkit', '엽서에 쓸 색과 한글 글꼴 고르기'],
  'design-toolkit': ['작은 화면에서도 읽히는지 확인하기', '완성한 안내 이미지를 휴대폰 화면 폭으로 줄여 보세요. 글자가 흐리면 원본에서 글자를 키우고, 글자는 읽히는데 파일만 크다면 내보낸 복사본을 압축하세요.', 'productive-browser', '편집과 압축 도구를 구분해서 쓰는 법'],
  'productive-browser': ['압축 전후를 공정하게 비교하기', '원본과 결과물의 가로·세로 픽셀 수를 먼저 맞추세요. 두 파일을 같은 크기로 열어 작은 한글과 로고 테두리를 비교하면 용량을 얼마나 더 줄일 수 있을지 판단하기 쉽습니다.', 'design-toolkit', '색상과 글꼴을 다시 조정하는 순서'],
};

export default async function Guide({
  params,
  locale = "ko"
}) {
  const {
    t,
    guides,
    sites: allSites
  } = await getLocaleData(locale);
  const path = href => localizedPath(href, locale);
  const {
    slug
  } = await params;
  const g = guides.find(g => g.slug === slug);
  if (!g) notFound();
  const step = locale === "ko" && nextSteps[slug];
  const labels = localizeEditorial(editorialLabels, locale);
  return <article className="wrap content-page">
    <JsonLd data={{
      "@context": "https://schema.org",
      "@type": "Article",
      headline: g.title,
      description: g.description,
      url: canonical(`/guide/${slug}`, locale),
      datePublished: locale === "ko" ? originalPublishedAt : "2026-10-29",
      dateModified: step ? '2026-12-24' : localizedContentDate(guideUpdatedAt(g), locale),
      author: {
        "@type": "Organization",
        name: t("사이트 맛집"),
        url: canonical("/about", locale)
      },
      publisher: {
        "@type": "Organization",
        name: t("사이트 맛집"),
        url: canonical("/", locale)
      },
      image: canonical("/").replace(/\/$/, "") + "/og.png",
      inLanguage: languageTags[locale]
    }} />
    <PageHeading title={g.title} description={g.description} eyebrow={`${g.eyebrow} · ${g.readTime}`} updated={(step ? '2026-12-24' : localizedContentDate(guideUpdatedAt(g), locale)).replaceAll("-", ".")} />
    <p className="editorial-byline"><Link href={path("/about/#editorial-policy")}>{labels.byline}</Link></p>
    <AffiliateDisclosure slug={slug} locale={locale} />
    <div className="article-layout"><div className="article-body"><p className="intro">{g.intro}</p><GuideComparison slug={slug} locale={locale} />{g.sections.map((section, i) => <section id={`section-${i}`} key={section.heading}><h2>{section.heading}</h2>{section.paragraphs.map((p, j) => <p key={j}>{p}</p>)}{section.sites?.map(s => {
            const registered = allSites.find(v => v.name === s.name);
            const url = registered?.url || s.url;
            return <a className="guide-site-link" href={path(/^https?:\/\//.test(url) ? url : `https://${url}`)} target="_blank" rel="noopener noreferrer" key={s.name}><strong>{s.name}<Icon name="arrow" size={16} /></strong><span>{s.note}</span></a>;
          })}{i === 1 && <AffiliateProducts slug={slug} locale={locale} />}</section>)}<p>{g.conclusion}</p> {step && <section><h2>{step[0]}</h2><p>{step[1]}</p><Link href={path(`/guide/${step[2]}/`)}>{step[3]} →</Link></section>}<GuideEvidence slug={slug} locale={locale} />{g.relatedCategories && <nav className="topic-links" aria-label={t("관련 사이트 모음")}>{g.relatedCategories.map(([id, label]) => <Link key={id} href={path(`/c/${id}/`)}>{label} →</Link>)}</nav>}<Link href={path("/#directory")}>{t("전체 사이트에서 더 찾아보기 →")}</Link></div><aside className="article-sidebar"><h2>{t("이 글에서")}</h2><a href="#choose">{labels.comparison}</a><a href="#try-it">{labels.exercise}</a>{g.sections.map((s, i) => <a key={s.heading} href={path(`#section-${i}`)}>{s.heading}</a>)}<Link href={path("/guides/")}>{t("다른 탐방 가이드 →")}</Link></aside></div>
  </article>;
}
