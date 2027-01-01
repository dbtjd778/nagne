import { allCategories } from '../data/sites'
import { guides } from '../data/guides'
import monthlyData from '../data/korean-monthly.json'
import visitData from '../data/visit-snapshot.json'
import rankingData from '../data/domain-rankings.json'
import { locales } from '../i18n/routing'
import { canonical, languageAlternates } from '../lib/metadata'
import { catalogueUpdatedAt, homeUpdatedAt, aboutUpdatedAt, privacyUpdatedAt, originalPublishedAt, guideUpdatedAt, localizedContentDate } from '../data/content-dates'
export const dynamic='force-static'
export default function sitemap(){
  const entries = [
    ['/', homeUpdatedAt],
    ['/rankings', [rankingData.snapshot,visitData.snapshot,monthlyData.snapshot].sort().at(-1)],
    ['/guides', guides.map(guideUpdatedAt).sort().at(-1)],
    ['/about', aboutUpdatedAt],
    ['/privacy', privacyUpdatedAt],
    ...['/contact', '/terms'].map(path => [path, originalPublishedAt]),
    ...allCategories.map(c => [`/c/${c.id}`, catalogueUpdatedAt]),
    ...guides.map(g => [`/guide/${g.slug}`, guideUpdatedAt(g)]),
  ]
  return entries.flatMap(([path, lastModified]) => locales.map(locale => ({url:canonical(path,locale),lastModified:locale==='ko' && ['/c/gl-games','/guide/virtual-travel','/guide/design-toolkit','/guide/productive-browser'].includes(path) ? '2026-12-24' : localizedContentDate(lastModified,locale),alternates:{languages:languageAlternates(path)},changeFrequency:['/','/rankings'].includes(path)?'weekly':'monthly',priority:path==='/'?1:path.startsWith('/guide/')?.8:.6})))
}
