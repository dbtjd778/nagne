import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { allSites } from '../src/data/sites.js'
import { visitCharts, visitSource } from '../src/data/visit-charts.js'
import ranking from '../src/data/domain-rankings.json' with {type:'json'}
import { exactHost, findVisits, findDomains, estimatedVisits, visitLabel } from '../src/lib/ranking.js'
import report from '../src/data/visit-snapshot.json' with {type:'json'}
import { rankText } from '../src/data/rank-text.js'
import { locales, localizedPath } from '../src/i18n/routing.js'
import { isAdvertisingContent } from '../src/lib/advertising.js'

test('annual visit estimates match the source and round only after averaging',()=>{
  for (const [host,share] of report.kr) {
    assert.equal(estimatedVisits('kr',host,'annual'),Math.round(report.koreaTotal*share/100))
    assert.equal(estimatedVisits('kr',host),Math.round(report.koreaTotal*share/1200))
  }
  for (const [host,,visits] of report.world) {
    assert.equal(estimatedVisits('world',host,'annual'),visits)
    assert.equal(estimatedVisits('world',host),Math.round(visits/12))
  }
  assert.equal(estimatedVisits('kr','unknown.example'),null)
  assert.equal(visitLabel(null,'ko'),'—')
  assert.equal(visitLabel(4215612500,'ko'),'42.16억 회')
  assert.equal(visitLabel(742260000000,'en'),'742.26B')
  for(const [market,chart] of Object.entries(visitCharts)) {
    for (const [,url] of chart){
      const annual=estimatedVisits(market,url,'annual')
      assert.ok(annual>0 && Number.isSafeInteger(annual))
      assert.equal(estimatedVisits(market,url),Math.round(annual/12))
    }
  }
})

test('static charts show localized monthly visits, switch and sources in every language',()=>{
  for(const lang of locales) {
    const html=readFileSync('out'+localizedPath('/rankings/',lang)+'index.html','utf8')
    const t=rankText(lang)
    assert.equal((html.match(/class="rank-count"/g)||[]).length,20)
    assert.ok(html.includes(t.method) && html.includes(t.monthly) && html.includes(t.annual))
    for(const market of ['kr','world'])for(const [,url] of visitCharts[market]){
      assert.ok(html.includes(visitLabel(estimatedVisits(market,url),lang)))
    }
  }
})

test('both visit charts preserve ten ordered values and local icons',()=>{
  for(const list of Object.values(visitCharts)){
    assert.equal(list.length,10)
    assert.equal(new Set(list.map(row=>exactHost(row[1]))).size,10)
    let total=0
    for(const [i,[name,host,share,icon]] of list.entries()){
      assert.ok(name && host && share>0 && (!i || list[i-1][2]>=share))
      total+=share
      if(icon)assert.ok(existsSync('out/icons/'+icon),name)
    }
    assert.ok(total<=100)
  }
})

test('search combines both markets without ranking an absent site or merging a subdomain',()=>{
  for (const host of new Set([...report.kr, ...report.world].map(row=>row[0]))) {
    const [item]=findVisits('https://'+host.toUpperCase()+'/news?q=x')
    assert.equal(item.host,exactHost(host))
    for(const market of ['kr','world']) {
      const index=report[market].findIndex(row=>row[0]===host)
      assert.deepEqual(item[market],index<0?null:{rank:index+1,share:report[market][index][1]})
    }
  }
  for(const [alias,host] of [['유튜브','youtube.com'],['ユーチューブ','youtube.com'],['谷歌','google.com']]){
    if (Object.values(visitCharts).flat().some(row=>exactHost(row[1])===host))assert.equal(findVisits(alias)[0].host,host)
  }
  for(const q of ['',' ','unlisted.example.org','/']) assert.deepEqual(findVisits(q),[])
})

test('exact matches keep original ranks, ignore www and never inherit a parent rank',()=>{
  const hosts=new Set(allSites.map(s=>exactHost(s.url)))
  const unique=new Set()
  for(const [host,kr,world] of ranking.records){
    assert.ok(hosts.has(host) && !unique.has(host))
    unique.add(host)
    assert.ok(kr || world)
    assert.ok(kr===null || (Number.isInteger(kr)&&kr>0&&kr<=1000))
    assert.ok(world===null || (Number.isInteger(world)&&world>0&&world<=1e6))
  }
  const list=[['mail.sample.org',null,null,'메일'],['sample.org',300,130,'예시'],['other.org',23,555,'Other Site']]
  assert.deepEqual(findDomains(list,'','kr').map(row=>row[1]),[23,300])
  assert.deepEqual(findDomains(list,'','world').map(row=>row[2]),[130,555])
  assert.deepEqual(findDomains(list,'https://www.sample.org/path','kr')[0],list[1])
  assert.deepEqual(findDomains(list,'메일','world'),[list[0]])
  assert.deepEqual(findDomains(list,'otherSITE','world'),[list[2]])
})

test('ranking sources, both tabs, preview boundaries and advertising separation in every locale',()=>{
  const production = process.env.CONTEXT ? process.env.CONTEXT === 'production' : process.env.SITE_ENV === 'production'
  const sitemap=readFileSync('out/sitemap.xml','utf8')
  for(const locale of locales) {
    const rankPath=localizedPath('/rankings/',locale)
    const adPath=localizedPath('/advertise/',locale)
    const html=readFileSync('out'+rankPath+'index.html','utf8')
    assert.equal((html.match(/role="tabpanel"/g)||[]).length,2)
    assert.match(html,/role="tabpanel"[^>]*hidden=""/)
    assert.ok(html.includes(visitSource) && html.includes('creativecommons.org/licenses/by/4.0/'))
    assert.ok(html.includes(rankText(locale).period))
    if (production) assert.ok(!html.includes('href="'+adPath+'"'))
    assert.ok(sitemap.includes(rankPath) && !sitemap.includes(adPath))
    assert.equal(isAdvertisingContent(rankPath),false)
    const t=rankText(locale)
    assert.ok(html.includes(t.analysis) && html.includes(t.explanation))
    for(const key of ['analysis','method','explanation','period'])assert.doesNotMatch(t[key],/[{}]|undefined/)
  }
})
