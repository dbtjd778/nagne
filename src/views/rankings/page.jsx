import {getLocaleData} from '../../i18n/server'
import {pageMetadata} from '../../lib/metadata'
import {exactHost} from '../../lib/ranking'
import {brands} from '../../data/ranking-brands'
import {searchAliases} from '../../data/search-aliases'
import {rankText} from '../../data/rank-text'
import data from '../../data/domain-rankings.json'
import TrafficCharts from '../../components/TrafficCharts'
import './ranking.css'

export function rankMetadata(locale){
  const t=rankText(locale)
  return pageMetadata(t.title,t.subtitle,'/rankings/',locale)
}
export default async function Rankings({locale='ko'}) {
  const t=rankText(locale)
  const {sites}=await getLocaleData(locale)
  const ranks=new Map(data.records.map(([domain,kr,world])=>[domain,[kr,world]]))
  const grouped=new Map()
  for(const site of sites) {
    const host=exactHost(site.url)
    if(!grouped.has(host)) grouped.set(host,new Set())
    const names=grouped.get(host)
    names.add(site.name)
    for(const alias of searchAliases[site.originalName || site.name] || [])names.add(alias)
    if(site.originalName)names.add(site.originalName)
  }
  const directory=new Set(grouped.keys())
  for(const [url,[name,,ko]] of Object.entries(brands)){
    const domain=exactHost(url)
    if(!grouped.has(domain)) grouped.set(domain,new Set())
    grouped.get(domain).add(name)
    if(ko) grouped.get(domain).add(ko)
  }
  const rows=Array.from(grouped,([host,names])=>[
    host,...(ranks.get(host)??[null,null]),[...names].join(' '),...(!directory.has(host)?[true]:[])
  ])
  return <article className="rank-page">
    <TrafficCharts t={t} locale={locale} rows={rows} popular={data.popular} month={data.krMonth} asOf={data.snapshot}/>
    <div className="rank-frame">
      <div className="lookup-credits">
      <p className="rank-credit">{t.source} · <a href="https://netapi.com/">NetAPI</a> · <a href="https://netapi.com/top-websites/kr/">{t.kr}</a> · <a href="https://netapi.com/top-1-mln-websites/">{t.world}</a> · <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a> · {t.selected}</p>
      <p className="rank-credit">{t.asof} {data.snapshot} · {t.month} {data.krMonth}</p>
      </div>
    </div>
  </article>
}
