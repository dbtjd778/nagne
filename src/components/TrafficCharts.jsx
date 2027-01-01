'use client'
import { useEffect, useState, useRef } from 'react'
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/Tabs'
import { visitCharts, visitSource, visitUpdated } from '../data/visit-charts'
import { estimatedVisits, visitLabel, chartPage, pageSize, monthlySites, exactHost } from '../lib/ranking'
import { brands } from '../data/ranking-brands'
import snapshot from '../data/visit-snapshot.json'
import korean from '../data/korean-monthly.json'
import { Icon } from './Icons'
import DomainLookup from './DomainLookup'

function Distribution({ chart, t, locale, region }) {
  const top=chart.slice(0,3)
  const sum=top.reduce((total,row)=>total+row[2],0)
  const precision=region==='kr'?1:2
  const parts=[...top,[t.others,null,100-sum]]
  const colors=['#345ffe','#41b6bd','#ffb15a','#e8ecf3']
  let start=0
  return <aside className="visit-breakdown">
    <h2>{t.distribution}</h2>
    <div className="distribution-body">
      <div className="distribution-ring">
        <svg viewBox="0 0 200 200" aria-hidden="true">
          {parts.map(([name,,share],i)=>{
            const offset=start
            start+=share
            return <circle key={name} cx="100" cy="100" r="86" pathLength="100" fill="none"
              stroke={colors[i]} strokeWidth="22" strokeDasharray={(share-.45)+' '+(100-share+.45)}
              transform={'rotate('+(-90+3.6*offset)+' 100 100)'}/>
          })}
        </svg>
        <div><span>{t.top3}</span><strong>{sum.toFixed(precision)}<span>%</span></strong></div>
      </div>
      <ul>{parts.map(([name,,share,,ko],i)=><li key={name}><i style={{backgroundColor:colors[i]}}/>
        <span>{locale==='ko'&&ko?ko:name}</span><b>{share.toFixed(precision)}%</b>
      </li>)}</ul>
    </div>
  </aside>
}

function SiteName({host,locale,t}){
  if(!host) return <span className="rank-site">{t.pending}</span>
  const [name,icon,ko]=brands[host]
  return <span className="rank-site">
    <span className="rank-logo" aria-hidden="true">{icon
      ? <img loading="lazy" decoding="async" alt="" width="29" height="29" src={'/icons/'+icon}/>
      : name[0]}</span>
    <span className="rank-name"><strong>{locale==='ko'&&ko?ko:name}</strong><small>{host.replace(/^www\./,'')}</small></span>
  </span>
}

function PageRange({page,t,onChange,size}){
  return <div className="chart-pager" role="group" aria-label={t.browse}>
    {Array.from({length:Math.ceil(size/pageSize)},(_,i)=>i+1).map(n=><button key={n} type="button"
      aria-current={page===n?'page':undefined} onClick={()=>onChange(n)}>
      {(n-1)*pageSize+1+'–'+Math.min(n*pageSize,size)}
    </button>)}
  </div>
}

const counted=monthlySites(korean.counts)

function ChartRows({market,scope,t,locale,page,popular,byVisits}){
  const popularity=market==='popular'
  const start=(page-1)*pageSize
  const rank=n=>n==null?'—':t.place.replace('{n}',n.toLocaleString(locale))
  const label=byVisits?t.monthlyTitle:popularity?t.popularityTitle:t[market]+' '+t.heading+' · '+t[scope]
  const data=popularity?popular:snapshot[market]
  return <>
    <div className="chart-labels rank-grid" aria-hidden="true">
      <span>{popularity?'#':t.rank}</span><span>{t.siteName}</span>
      <span className="visit-count-label">{popularity?<>{t.krMonthly}<small>{korean.month}</small></>:t.visits}</span>
      {!byVisits&&<span className="visit-share-label">{popularity?t.popShort:t.portion}</span>}
    </div>
    <ol aria-label={label} start={start+1}>
      {data.slice(start,start+pageSize).map(([host,pct,total],i)=>{
        const n=start+i+1
        const visits=popularity ? korean.counts[exactHost(host)] : host ? estimatedVisits(market,host,scope) : Math.round(total/(scope==='annual'?1:12))
        const Tag=host?'a':'div'
        return <li key={n} value={n}>
          <Tag className="rank-grid" {...(host?{href:'https://'+host+'/',target:'_blank',rel:'noopener noreferrer'}:{})}>
            <span className="ordinal">{n}</span>
            <SiteName host={host} locale={locale} t={t}/>
            {popularity ? <>
              <strong className="rank-count">{visits ? <><span className="sr-only">{korean.month} · {t.krMonthly} </span>{visitLabel(visits,locale)}</> : <span aria-label={t.noRank}>—</span>}</strong>
              {!byVisits&&<span className="share"><span className="sr-only">{t.popShort} </span>{rank(pct)}</span>}
            </> : <>
              <strong className="rank-count"><span className="sr-only">{t[scope]+' · '+t.visits+' '}</span>{visitLabel(visits,locale)}</strong>
              <span className="share"><span className="rail" aria-hidden="true"><span style={{width:pct+'%'}} /></span>
                <span className="sr-only">{t.portion} </span>{pct.toFixed(market==='kr'?1:2)}%</span>
            </>}
            {host && <><Icon className="out-arrow" name="arrow" size={17}/><span className="sr-only">{t.open}</span></>}
          </Tag>
        </li>
      })}
    </ol>
  </>
}

export default function TrafficCharts({t,locale,rows,popular,month,asOf}){
  const [region,setRegion]=useState('kr')
  const [scope,setScope]=useState('monthly')
  const [page,setPage]=useState(1)
  const [onlyCounts,setOnlyCounts]=useState(false)
  const selected=onlyCounts?counted:popular
  const currentMonth=onlyCounts?korean.month:month
  const retrieved=onlyCounts?korean.snapshot:asOf
  const toolbar=useRef(null)
  const isPopular=region==='popular'
  useEffect(()=>{
    const sync=()=>{
      const params=new URLSearchParams(location.search)
      const market=['world','popular'].includes(params.get('region'))?params.get('region'):'kr'
      setRegion(market)
      setScope(params.get('period')==='annual'?'annual':'monthly')
      const only=market==='popular' && params.get('counts')==='1' && counted.length>0
      setOnlyCounts(only)
      setPage(chartPage(market,params.get('page'),only?counted.length:100))
    }
    sync()
    addEventListener('popstate',sync)
    return ()=>removeEventListener('popstate',sync)
  },[])
  function change({market=region,period=scope,n=page,only=onlyCounts}) {
    const url=new URL(location.href)
    const params=url.searchParams
    if(market==='kr')params.delete('region')
    else params.set('region',market)
    if(period==='annual'&&market!=='popular')params.set('period',period)
    else params.delete('period')
    if(only && market==='popular')params.set('counts','1')
    else params.delete('counts')
    if(n>1)params.set('page',String(n))
    else params.delete('page')
    history.replaceState(history.state,'',url.pathname+url.search)
    setRegion(market)
    setOnlyCounts(only && market==='popular')
    setScope(period)
    setPage(n)
  }
  function jump(n,options={}){
    change({n,...options})
    toolbar.current?.focus({preventScroll:true})
    toolbar.current?.scrollIntoView({block:'start',behavior:'instant'})
  }
  return <>
    <header className="rank-hero">
      <div className="rank-frame">
        <h1>{onlyCounts?t.monthlyTitle:isPopular?t.popularityTitle:t.heading}</h1>
        <div className="rank-meta">
          <span>{isPopular?t.month+' '+currentMonth:t.period}</span><span>{onlyCounts?'TrafLens':isPopular?'NetAPI':t.estimate}</span>
          <a href="#lookup"><Icon name="search" size={16}/>{t.searchShort}</a>
        </div>
      </div>
    </header>
    <div className="rank-frame">
      <Tabs className="traffic" value={region} onValueChange={market=>change({market,n:1})}>
        <div className="traffic-toolbar" ref={toolbar} tabIndex={-1}>
          <TabsList aria-label={t.market}>
            <TabsTrigger value="kr"><img src="/icons/visits-kr.png" width="24" height="16" alt=""/>{t.krTab}<small>10</small></TabsTrigger>
            <TabsTrigger value="world"><Icon name="globe" size={20}/>{t.worldTab}<small>100</small></TabsTrigger>
            <TabsTrigger value="popular">{t.popular}<small>100</small></TabsTrigger>
          </TabsList>
          {isPopular?<div role="group" className="rank-scope" aria-label={t.popular}>
            <button type="button" aria-pressed={!onlyCounts} onClick={()=>change({only:false,n:1})}>{t.allPopular} {popular.length}</button>
            <button type="button" aria-pressed={onlyCounts} disabled={!counted.length} onClick={()=>change({only:true,n:1})}>{t.withVisits} {counted.length}</button>
          </div>:<div role="group" className="rank-scope" aria-label={t.scope}>
            {['monthly','annual'].map(value=><button type="button" key={value} aria-pressed={value===scope}
              onClick={()=>change({period:value})}>{t[value]}</button>)}
          </div>}
        </div>
        <div aria-live="polite" className="sr-only">{onlyCounts?t.monthlyTitle:t[region]+' · '+(isPopular?t.popShort:t[scope]+' '+t.visits)} · {(page-1)*pageSize+1}–{region==='kr'?10:Math.min(page*pageSize,isPopular?selected.length:100)}</div>
        {['kr','world','popular'].map(id=>{
          const current=id===region?page:1
          const popularity=id==='popular'
          const size=popularity?selected.length:visitCharts[id].length
          return <TabsContent value={id} key={id} forceMount hidden={id!==region}>
            <div className="ranking-columns">
              <section className={'rank-chart'+(popularity?' popularity':'')+(popularity&&onlyCounts?' by-visits':'')}>
                {popularity&&<p className="pop-note">{onlyCounts?t.monthlyInfo.replace('{n}',counted.length):t.popInfo}</p>}
                {size>pageSize&&<PageRange size={size} page={current} t={t} onChange={n=>change({n})}/>}
                <ChartRows market={id} scope={scope} t={t} locale={locale} page={current} popular={selected} byVisits={popularity&&onlyCounts}/>
                {size>pageSize&&<PageRange size={size} page={current} t={t} onChange={jump}/>}
                {id==='kr'&&<div className="kr-more">
                  <span>{t.krInfo}</span>
                  <button type="button" onClick={()=>jump(1,{market:'popular',only:true})}>
                    {t.monthlyTitle} ({counted.length})<Icon name="right" size={16}/>
                  </button>
                  <button type="button" onClick={()=>jump(1,{market:'popular',only:false})}>
                    {t.popularityTitle}<Icon name="right" size={16}/>
                  </button>
                </div>}
              </section>
              {popularity ? <aside className="visit-breakdown pop-source">
                <h2>{t.detail}</h2>
                <p>{onlyCounts?t.monthlyMethod:t.popMethod}</p>
                <p>{t.month} <b>{currentMonth}</b></p>
                <p>{t.asof} <time dateTime={retrieved}>{retrieved}</time></p>
                {!onlyCounts&&<p className="rank-credit"><a href="https://netapi.com/top-websites/kr/">NetAPI · {t.kr}</a> · <a href="https://netapi.com/top-1-mln-websites/">{t.world}</a> · <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a></p>}
                <p className="rank-credit"><a href="https://traflens.com/rankings/country/kr">TrafLens</a> · {t.krMonthly} · {korean.month}</p>
              </aside> : <Distribution chart={visitCharts[id]} region={id} t={t} locale={locale}/>}
            </div>
          </TabsContent>
        })}
      </Tabs>
      {!isPopular&&<div className="chart-foot">
        <details>
          <summary>{t.detail} <Icon name="down" size={16}/></summary>
          <p>{t.asof} <time dateTime={visitUpdated}>{visitUpdated}</time></p>
          <p>{t.method}</p><p>{t.note}</p><p>{t.explanation}</p><p>{t.analysis}</p>
          <a className="source-link" href="/earth/credits.txt">Solar System Scope · CC BY 4.0</a>
        </details>
        <div className="chart-credit">{t.source} · <a href={visitSource} target="_blank" rel="noopener noreferrer">One Little Web, Digital Market Intelligence</a></div>
      </div>}
      <section className="domain-section" id="lookup">
        <h2>{t.lookup}</h2>
        <DomainLookup t={t} locale={locale} rows={rows} scope={scope} korean={korean}/>
      </section>
    </div>
  </>
}
