import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { allSites } from '../src/data/sites.js'
import { brands } from '../src/data/ranking-brands.js'
import { visitCharts, visitSource } from '../src/data/visit-charts.js'
import ranking from '../src/data/domain-rankings.json' with {type:'json'}
import { chartPage, pageSize, exactHost, findVisits, findDomains, estimatedVisits, visitLabel, monthlySites } from '../src/lib/ranking.js'
import korean from '../src/data/korean-monthly.json' with {type:'json'}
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
    if(!host)continue
    assert.equal(estimatedVisits('world',host,'annual'),visits)
    assert.equal(estimatedVisits('world',host),Math.round(visits/12))
  }
  assert.equal(estimatedVisits('kr','unknown.example'),null)
  assert.equal(visitLabel(null,'ko'),'—')
  assert.equal(visitLabel(4215612500,'ko'),'42.16억 회')
  assert.equal(visitLabel(742260000000,'en'),'742.26B')
  for(const [market,chart] of Object.entries(visitCharts)) {
    for (const [,url] of chart){
      if(!url)continue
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
    assert.equal((html.match(/class="rank-count"/g)||[]).length,50)
    assert.ok(html.replaceAll('<!-- -->','').includes('81–100') && html.includes(t.popInfo))
    assert.ok(html.includes(t.method) && html.includes(t.monthly) && html.includes(t.annual))
    for(const market of ['kr','world'])for(const [,url] of visitCharts[market].slice(0,pageSize)){
      if(!url)continue
      assert.ok(html.includes(visitLabel(estimatedVisits(market,url),lang)))
    }
  }
})

test('visit charts preserve 10 Korean and 100 worldwide ordered values and local icons',()=>{
  for(const [market,list] of Object.entries(visitCharts)){
    assert.equal(list.length,market==='kr'?10:100)
    const sites=list.filter(row=>row[1])
    assert.equal(new Set(sites.map(row=>exactHost(row[1]))).size,sites.length)
    let total=0
    for(const [i,[name,host,share,icon]] of list.entries()){
      assert.ok(((name && host) || (market==='world' && i>=10 && host===null)) && share>0 && (!i || list[i-1][2]>=share))
      total+=share
      if(icon)assert.ok(existsSync('out/icons/'+icon),name)
    }
    assert.ok(total<=100)
  }
})

test('search combines both markets without ranking an absent site or merging a subdomain',()=>{
  for (const host of new Set([...report.kr, ...report.world].map(row=>row[0]))) {
    if(!host)continue
    const [item]=findVisits('https://'+host.toUpperCase()+'/news?q=x')
    assert.equal(item.host,exactHost(host))
    for(const market of ['kr','world']) {
      const index=report[market].findIndex(row=>row[0]===host)
      assert.deepEqual(item[market],index<0?null:{rank:index+1,share:report[market][index][1]})
    }
  }
  for(const [alias,host] of [['유튜브','youtube.com'],['ユーチューブ','youtube.com'],['谷歌','google.com']]){
    if (Object.values(visitCharts).flat().some(row=>row[1]&&exactHost(row[1])===host))assert.equal(findVisits(alias)[0].host,host)
  }
  for(const q of ['',' ','unlisted.example.org','/']) assert.deepEqual(findVisits(q),[])
})

test('exact matches keep original ranks, ignore www and never inherit a parent rank',()=>{
  const hosts=new Set(allSites.map(s=>exactHost(s.url)))
  for (const host of Object.keys(brands))hosts.add(exactHost(host))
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

test('ranking sources, all three tabs, preview boundaries and advertising separation in every locale',()=>{
  const production = process.env.CONTEXT ? process.env.CONTEXT === 'production' : process.env.SITE_ENV === 'production'
  const sitemap=readFileSync('out/sitemap.xml','utf8')
  for(const locale of locales) {
    const rankPath=localizedPath('/rankings/',locale)
    const adPath=localizedPath('/advertise/',locale)
    const html=readFileSync('out'+rankPath+'index.html','utf8')
    assert.equal((html.match(/role="tabpanel"/g)||[]).length,3)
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

test('pagination is bounded and search reaches the last of 100 ranked websites',()=>{
  for (const bad of [0,6,-1,1.5,'-','infinity'])assert.equal(chartPage('world',bad),1)
  assert.equal(chartPage('kr',5),1)
  assert.equal(chartPage('popular','4',42),1)
  assert.equal(chartPage('popular','3',42),3)
  for(const region of ['world','popular'])assert.equal(chartPage(region,'5')*pageSize,100)
  const [last]=report.world.at(-1)
  if(last)assert.equal(findVisits(last)[0].world.rank,100)
})
test('monthly comparison and search cover reviewed sites independently of the popularity list',()=>{
  const rows=monthlySites(korean.counts)
  assert.ok(rows.length>0 && rows.length<=50)
  assert.equal(rows.length,Object.keys(korean.counts).length)
  for(const [i,[url,count]] of rows.entries()){
    assert.equal(count,korean.counts[exactHost(url)])
    assert.ok(!i || count<=rows[i-1][1])
    const icon=brands[url][1]
    if(icon)assert.ok(existsSync('out/icons/'+icon))
    assert.deepEqual(monthlySites(korean.counts,url)[0],[url,count])
  }
  const counts={'map.naver.com':55550000,'naver.com':67100000,'unreviewed.example':123456789}
  assert.deepEqual(monthlySites(counts).map(r=>r[1]),[67100000,55550000])
  assert.deepEqual(monthlySites(counts,'네이버 지도'),[['map.naver.com',55550000]])
  assert.equal(visitLabel(counts['map.naver.com'],'ko'),'5,555만 회')
  for(const locale of locales){
    const html=readFileSync('out'+localizedPath('/rankings/',locale)+'index.html','utf8')
    assert.ok(html.includes('https://traflens.com/rankings/country/kr') && html.includes(korean.month))
  }
})
test('100 reviewed Korean popularity rows preserve the provider ranks and have local icons or a fallback',()=>{
  assert.equal(ranking.popular.length,100)
  assert.equal(new Set(ranking.popular.map(r=>exactHost(r[0]))).size,100)
  for(const [i,[host,kr,world]] of ranking.popular.entries()){
    const [name,icon]=brands[host]
    assert.ok(name && (!icon || existsSync('out/icons/'+icon)))
    assert.ok(kr>(ranking.popular[i-1]?.[1]||0))
    assert.ok(world===null || world>=1 && world<=1e6)
    const record=ranking.records.find(r=>r[0]===exactHost(host))
    assert.deepEqual(record.slice(1),[kr,world])
  }
})
