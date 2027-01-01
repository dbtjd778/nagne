import test from 'node:test'
import assert from 'node:assert/strict'
import { parseReport } from '../scripts/visit-report.mjs'
import { updateDomains } from '../scripts/update-domain-rankings.mjs'

const prev={period:['2025-11','2026-10']}
const next='Dec 2025 – Nov 2026'
const sites=['Google','Youtube','Facebook','Instagram','ChatGPT','Reddit','Gmail','X (Twitter)','Wikipedia','Whatsapp']
const domains=['www.google.com','www.youtube.com','www.facebook.com','www.instagram.com','chatgpt.com','www.reddit.com','mail.google.com','x.com','wikipedia.org','whatsapp.com']
const rows=sites.map((site,i)=>
  '<tr data-website-name="'+site+'"><td class="olw-wv2-rank">'+(i+1)+'</td>'+
  '<th><span class="olw-wv2-site-name">'+site+'</span><a href="https://'+domains[i]+'"></a></th>'+
  '<td>Industry</td><td><strong>'+(10-i)+'B</strong></td><td class="olw-wv2-progress-value">'+(10-i)+'%</td></tr>')
const report='<span class="olw-hero-badge-text">'+next+'</span><p data-olw-wv2-top100-lede>'+next+'</p>'+
  '<strong>7,600</strong><span class="olw-wv2-metric-note">published websites in the dataset</span>'+
  '<table><caption>Country traffic ranking for the last 12 months</caption><tr data-country-name="south korea"><th>South Korea</th><td>2.1B</td></tr></table>'+
  '<div><h4>Most visited websites in South Korea</h4><p>'+next+'</p><ol>'+
  sites.toReversed().map((name,i)=>'<li>'+name+' <span>'+(10-i)+'%</span></li>').join('')+'</ol></div>'+
  '<table class="olw-wv2-ranking-table"><thead><tr><th>12-month visits</th></tr></thead><tbody>'+rows.join('')+'</tbody></table>'

test('a new month replaces both top tens, counts, sample and period together',()=>{
  const parsed=parseReport(report,prev,'2026-12-07')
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
    report.replace('Youtube','Google'),report.replace(rows[9],''),report.replace('10%','0.1%')
  ]) assert.throws(()=>parseReport(bad,prev,'2026-12-07'))
  assert.throws(()=>parseReport(report,prev,'2026-11-30'))
})

test('invalid Korean filename dates and truncated CSV cannot replace the previous ranks',async()=>{
  await assert.rejects(updateDomains('a','b','2026-12-01','2026-13'),/Invalid NetAPI/)
  await assert.rejects(updateDomains('package.json','package.json','2026-12-01','2026-11'),/unordered/)
})
