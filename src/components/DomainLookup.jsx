'use client'
import {useMemo, useState} from 'react'
import { Icon } from './Icons'
import { findDomains, findVisits, estimatedVisits, visitLabel, monthlySites, exactHost } from '../lib/ranking'
import { localizedPath } from '../i18n/routing'

export default function DomainLookup({ t, locale, rows, scope, korean }) {
  const [query, setQuery] = useState('')
  const [region, setRegion] = useState('kr')
  const [limit, setLimit] = useState(8)
  const results = useMemo(()=>findDomains(rows, query, region),[rows,query,region])
  const visits = useMemo(()=>findVisits(query),[query])
  const matchedCounts=useMemo(()=>query.trim()?monthlySites(korean.counts,query):[],[query,korean])
  const number = new Intl.NumberFormat(locale)
  const value = rank => rank == null ? <span aria-label={t.noRank}>—</span> : number.format(rank)
  return <div className="domain-lookup">
    <div className="domain-controls">
      <label><Icon name="search" size={19}/><input type="search" aria-label={t.domain} value={query} maxLength={150} placeholder={t.domain} onChange={e=>{setQuery(e.target.value);setLimit(8)}}/></label>
    </div>
    {visits.length>0 && <section className="visit-matches" aria-live="polite">
      <h3>{t.topMatches} <small>{t[scope]} · {t.visits}</small></h3>
      <table><thead><tr><th scope="col">{t.siteName}</th><th scope="col">{t.kr} · 10</th><th scope="col">{t.world} · 100</th></tr></thead>
      <tbody>{visits.slice(0,limit).map(item=><tr key={item.host}>
        <th scope="row">{locale==='ko'&&item.ko?item.ko:item.name}</th>
        {['kr','world'].map(market=><td key={market}>{item[market] ?
          <><strong>{t.place.replace('{n}',item[market].rank)}</strong> <small>{visitLabel(estimatedVisits(market,item.url,scope),locale)}<span className="match-share">{item[market].share.toFixed(market==='kr'?1:2)}%</span></small></> :
          <small>{t.outside}</small>}</td>)}
      </tr>)}</tbody></table>
      {visits.length>limit && <div className="lookup-footer"><button type="button" onClick={()=>setLimit(n=>n+20)}>{t.more}<Icon name="down" size={16}/></button></div>}
    </section>}
    {matchedCounts.length>0 && <section className="visit-matches monthly-matches" aria-live="polite">
      <h3>{t.krMonthly} <small><a className="source-link" href="https://traflens.com/rankings/country/kr">TrafLens</a> · {korean.month} · {t.estimate}</small></h3>
      <table><tbody>{matchedCounts.slice(0,limit).map(([url,count])=><tr key={url}>
        <th scope="row">{exactHost(url)}</th><td>{visitLabel(count,locale)}</td>
      </tr>)}</tbody></table>
      {matchedCounts.length>limit && <div className="lookup-footer"><button type="button" onClick={()=>setLimit(n=>n+20)}>{t.more}<Icon name="down" size={16}/></button></div>}
    </section>}
    <div className="domain-controls index-heading">
      <h3>{t.index}</h3>
      <label className="order"><select aria-label={t.order} value={region} onChange={e=>{setRegion(e.target.value);setLimit(8)}}>
        <option value="kr">{t.sortKr}</option><option value="world">{t.sortWorld}</option>
      </select><Icon name="down" size={17}/></label>
    </div>
    <p className="index-intro">{t.intro}</p>
    <table><thead><tr><th scope="col">{t.site}</th><th scope="col" aria-sort={region==='kr'?'ascending':undefined}>{t.kr}</th><th scope="col" aria-sort={region==='world'?'ascending':undefined}>{t.world}</th></tr></thead>
    <tbody>{results.slice(0,limit).map(([host,kr,world,,external])=><tr key={host}>
      <th scope="row">{external ? host : <a href={localizedPath('/?q='+encodeURIComponent(host)+'#directory',locale)}>{host}</a>}</th><td>{value(kr)}</td><td>{value(world)}</td>
    </tr>)}</tbody></table>
    <div className="lookup-footer" role="status">
      {results.length===0 ? t.nothing : <span>{Math.min(results.length,limit)} / {number.format(results.length)}</span>}
      {results.length>limit && <button type="button" onClick={()=>setLimit(n=>n+20)}>{t.more} <Icon name="down" size={16}/></button>}
    </div>
    <small>{t.matching}</small>
  </div>
}
