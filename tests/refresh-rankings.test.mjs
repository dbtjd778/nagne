import test from 'node:test'
import assert from 'node:assert/strict'
import { brands } from '../src/data/ranking-brands.js'
import { parseReport } from '../scripts/visit-report.mjs'
import { updateDomains } from '../scripts/update-domain-rankings.mjs'
import { koreaEstimates } from '../scripts/korea-traffic.mjs'

const prev={period:['2025-11','2026-10']}
const next='Dec 2025 – Nov 2026'
const sites=['Google','Youtube','Facebook','Instagram','ChatGPT','Reddit','Gmail','X (Twitter)','Wikipedia','Whatsapp']
const domains=['www.google.com','www.youtube.com','www.facebook.com','www.instagram.com','chatgpt.com','www.reddit.com','mail.google.com','x.com','wikipedia.org','www.whatsapp.com']
const extra=Object.keys(brands).filter(host=>!domains.includes(host)).slice(0,90)
const worldwide=[...sites,...extra.map(host=>brands[host][0])]
const rows=worldwide.map((site,i)=>
  '<tr data-website-name="'+site+'"><td class="olw-wv2-rank">'+(i+1)+'</td>'+
  '<th><span class="olw-wv2-site-name">'+site+'</span><a href="https://'+(domains[i]||extra[i-10])+'"></a></th>'+
  '<td>Industry</td><td><strong>'+(i<10?10-i:0.2)+'B</strong></td><td class="olw-wv2-progress-value">'+(i<10?10-i:0.2)+'%</td></tr>')
const report='<span class="olw-hero-badge-text">'+next+'</span><p data-olw-wv2-top100-lede>'+next+'</p>'+
  '<strong>7,600</strong><span class="olw-wv2-metric-note">published websites in the dataset</span>'+
  '<table><caption>Country traffic ranking for the last 12 months</caption><tr data-country-name="south korea"><th>South Korea</th><td>2.1B</td></tr></table>'+
  '<div><h4>Most visited websites in South Korea</h4><p>'+next+'</p><ol>'+
  sites.toReversed().map((name,i)=>'<li>'+name+' <span>'+(10-i)+'%</span></li>').join('')+'</ol></div>'+
  '<table class="olw-wv2-ranking-table"><thead><tr><th>12-month visits</th></tr></thead><tbody>'+rows.join('')+'</tbody></table>'

test('a new month replaces all 110 estimates, sample and period together',()=>{
  const parsed=parseReport(report,prev,'2026-12-07')
  assert.equal(parsed.world.length,100)
  assert.deepEqual(parsed.world[99],[extra[89],0.2,200000000])
  assert.deepEqual(parsed.period,['2025-12','2026-11'])
  assert.equal(parsed.sample,7600)
  assert.equal(parsed.koreaTotal,2100000000)
  assert.deepEqual(parsed.kr[0],['www.whatsapp.com',10])
  assert.deepEqual(parsed.world[0],['www.google.com',10,10000000000])
})

test('reject stale or incomplete data, mixed periods, unsafe links and inconsistent measurements',()=>{
  for(const bad of [
    report.replace(next,'Nov 2025 – Oct 2026'),
    report.replaceAll(next,'Nov 2024 – Oct 2025'),
    report.replaceAll(next,'Nov 2025 – Nov 2026'),
    report.replace('7,600',''),report.replace('10B','11B'),report.replace('2.1B','0B'),
    report.replace('www.google.com','malicious.invalid'), report.replace('Whatsapp','Unreviewed'),
    report.replace('Youtube','Google'),report.replace(rows[9],''),report.replace(rows[99],''),report.replace('10%','0.1%')
  ]) assert.throws(()=>parseReport(bad,prev,'2026-12-07'))
  assert.throws(()=>parseReport(report,prev,'2026-11-30'))
})

test('invalid Korean filename dates and truncated CSV cannot replace the previous ranks',async()=>{
  await assert.rejects(updateDomains('a','b','2026-12-01','2026-13'),/Invalid NetAPI/)
  await assert.rejects(updateDomains('package.json','package.json','2026-12-01','2026-11'),/unordered/)
})

test('a previously unreviewed entry exposes only figures and no external name or destination',()=>{
  const changed=report.replace(rows[99],rows[99].replaceAll(brands[extra[89]][0],'New Brand').replace(extra[89],'new-brand.example'))
  const parsed=parseReport(changed,prev,'2026-12-07')
  assert.deepEqual(parsed.world[99],[null,0.2,200000000])
  assert.doesNotMatch(JSON.stringify(parsed),/New Brand|new-brand/)
})

const localRows=Array.from({length:50},(_,i)=>'<tr><td>'+(i+1)+'</td><th>'+
  (i===0?'WWW.Naver.com':i===1?'map.naver.com':'unreviewed'+i+'.example')+
  '</th><td>50% share</td><td title="1,000">1K</td><td title="2,000">2K</td></tr>')
const localTable='<title>Top Websites in South Korea (November 2026) | TrafLens</title>'+
  '<table><thead><tr><th>#</th><th>Website</th><th>Country share</th><th>Local visits</th><th>Worldwide</th></tr></thead>'+
  '<tbody>'+localRows.join('')+'</tbody></table>'
test('monthly estimates use Korean visits and only exact reviewed domains, including subdomains',()=>{
  const result=koreaEstimates(localTable,null,'2026-12-10')
  assert.deepEqual(result,{month:'2026-11',counts:{'naver.com':1000,'map.naver.com':1000}})
  const previous={...result,snapshot:'2026-12-10'}
  for(const bad of [localTable.replace('Local visits','Visits'),localTable.replace(localRows[5],''),
    localTable.replace('November','October'),localTable.replace('November','December'),
    localTable.replace('50%','70%'),localTable.replace('1,000','100'),
    localTable.replace('map.naver.com','naver.com'),localTable.replace('map.naver.com','unlisted.example')]){
    assert.throws(()=>koreaEstimates(bad,previous,'2026-12-11'))
  }
})
