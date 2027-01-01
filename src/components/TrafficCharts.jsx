'use client'
import { useEffect, useState } from 'react'
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/Tabs'
import { visitCharts, visitSource, visitUpdated } from '../data/visit-charts'
import { estimatedVisits, visitLabel } from '../lib/ranking'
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

export default function TrafficCharts({ t, locale, rows }) {
  const [region, setRegion] = useState('kr')
  const [scope, setScope] = useState('monthly')
  useEffect(()=>{
    const sync=()=>{
      const params=new URLSearchParams(location.search)
      setRegion(params.get('region')==='world'?'world':'kr')
      setScope(params.get('period')==='annual'?'annual':'monthly')
    }
    sync()
    addEventListener('popstate',sync)
    return ()=>removeEventListener('popstate',sync)
  },[])
  function change(key,value) {
    const url=new URL(location.href)
    if (value==='world'||value==='annual') url.searchParams.set(key,value)
    else url.searchParams.delete(key)
    history.replaceState(null,'',url.pathname+url.search+url.hash)
    if(key==='region')setRegion(value)
    else setScope(value)
  }
  return <>
    <Tabs className="traffic" value={region} onValueChange={value=>change('region',value)}>
      <div className="traffic-toolbar">
        <TabsList aria-label={t.market}>
          <TabsTrigger value="kr"><img src="/icons/visits-kr.png" width="24" height="16" alt=""/>{t.kr}</TabsTrigger>
          <TabsTrigger value="world"><Icon name="globe" size={20}/>{t.world}</TabsTrigger>
        </TabsList>
        <div role="group" className="rank-scope" aria-label={t.scope}>
          {['monthly','annual'].map(value=><button type="button" key={value} aria-pressed={value===scope}
            onClick={()=>change('period',value)}>{t[value]}</button>)}
        </div>
      </div>
      <div aria-live="polite" className="sr-only">{t[region]} · {t[scope]} · {t.visits}</div>
      {['kr','world'].map(id=><TabsContent value={id} key={id} forceMount hidden={id!==region}>
        <div className="ranking-columns">
          <section className="rank-chart">
            <div className="chart-labels rank-grid" aria-hidden="true">
              <span>{t.rank}</span><span>{t.siteName}</span>
              <span className="visit-count-label">{t.visits}</span>
              <span className="visit-share-label">{t.portion}</span>
            </div>
            <ol aria-label={t[id]+' '+t.heading+' · '+t[scope]}>
              {visitCharts[id].map(([name,host,pct,icon,ko],i)=>
                <li key={host}><a className="rank-grid" href={'https://'+host+'/'} target="_blank" rel="noopener noreferrer">
                  <span className="ordinal">{i+1}</span>
                  <span className="rank-site">
                    <span className="rank-logo" aria-hidden="true">{icon?<img alt="" width="29" height="29" src={'/icons/'+icon}/>:name[0]}</span>
                    <span className="rank-name"><strong>{locale==='ko'&&ko?ko:name}</strong><small>{host.replace(/^www\./,'')}</small></span>
                  </span>
                  <strong className="rank-count"><span className="sr-only">{t[scope]+' · '+t.visits+' '}</span>{visitLabel(estimatedVisits(id,host,scope),locale)}</strong>
                  <span className="share"><span className="rail" aria-hidden="true"><span style={{width:pct+'%'}} /></span>
                    <span className="sr-only">{t.portion} </span>{pct.toFixed(id==='kr'?1:2)}%</span>
                  <Icon className="out-arrow" name="arrow" size={17}/><span className="sr-only">{t.open}</span>
                </a></li>)}
            </ol>
          </section>
          <Distribution chart={visitCharts[id]} region={id} t={t} locale={locale}/>
        </div>
      </TabsContent>)}
    </Tabs>
    <div className="chart-foot">
      <details>
        <summary>{t.detail} <Icon name="down" size={16}/></summary>
        <p>{t.asof} <time dateTime={visitUpdated}>{visitUpdated}</time></p>
        <p>{t.method}</p><p>{t.note}</p><p>{t.explanation}</p><p>{t.analysis}</p>
        <a className="source-link" href="/earth/credits.txt">Solar System Scope · CC BY 4.0</a>
      </details>
      <div className="chart-credit">{t.source} · <a href={visitSource} target="_blank" rel="noopener noreferrer">One Little Web, Digital Market Intelligence</a></div>
    </div>
    <section className="domain-section" id="lookup">
      <h2>{t.lookup}</h2>
      <DomainLookup t={t} locale={locale} rows={rows} scope={scope}/>
    </section>
  </>
}
