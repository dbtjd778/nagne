import { load } from 'cheerio'
import { brands } from '../src/data/ranking-brands.js'

const months='Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ')
const normalize=name=>name.toLowerCase().replace(/[ .!-]/g,'')
const bare=host=>host.replace(/^www\./,'')
const byHost=new Map(Object.keys(brands).map(host=>[bare(host),host]))
const byName=new Map(Object.entries(brands).map(([host,[name]])=>[normalize(name),host]))
byName.set('x(twitter)','x.com')
byName.set('bbccouk','bbc.co.uk')
byName.set('googlegemini','gemini.google.com')

function knownHost(name) {
  const host=byName.get(normalize(name))
  if (!host) throw Error('New visit chart entry needs review in ranking-brands.js')
  return host
}

function period(text) {
  const match=text.match(/\b([A-Z][a-z]{2}) (\d{4})\s*[–—-]\s*([A-Z][a-z]{2}) (\d{4})\b/)
  if (!match) throw Error('Missing reporting period')
  const [,start,y1,end,y2]=match
  const a=months.indexOf(start)+1, b=months.indexOf(end)+1
  if (!a || !b || (y2-y1)*12+b-a!==11) throw Error('Expected 12 consecutive months')
  return [y1+'-'+String(a).padStart(2,'0'),y2+'-'+String(b).padStart(2,'0')]
}

function visits(text) {
  const match=/^(\d+(?:\.\d+)?)([MBT])$/.exec(text.trim())
  if (!match) throw Error('Missing annual visit count')
  const count=Math.round(+match[1]*{M:1e6,B:1e9,T:1e12}[match[2]])
  if (!Number.isSafeInteger(count) || count<=0) throw Error('Invalid visit count')
  return count
}

function share(text) {
  const match=/^(\d+(?:\.\d{1,2})?)%$/.exec(text.trim())
  if (!match || +match[1]<=0 || +match[1]>100) throw Error('Invalid share')
  return +match[1]
}

function validateChart(rows,length) {
  if (rows.length!==length || new Set(rows.map(r=>r[0])).size!==length) throw Error('Incomplete or duplicate chart')
  if (rows.some((row,i)=>i && (row[1]>rows[i-1][1] || row[2]>rows[i-1][2])) ||
      rows.reduce((sum,r)=>sum+r[1],0)>100) throw Error('Unexpected order or share total')
}

// Read just the published comparison tables. Never copy external HTML, links or logos.
export function parseReport(html,previous,today) {
  const $=load(html)
  const range=period($('[data-olw-wv2-top100-lede]').first().text())
  const korea=$('h4').filter((_,el)=>$(el).text().trim()==='Most visited websites in South Korea').parent()
  if (korea.length!==1 || period(korea.children('p').text()).join()!==range.join() ||
      period($('.olw-hero-badge-text').first().text()).join()!==range.join()) throw Error('Reporting periods differ')
  if (range[1]<previous.period[1] || range[1]>=today.slice(0,7)) throw Error('Stale or unfinished period')
  const metric=$('.olw-wv2-metric-note').filter((_,el)=>$(el).text().includes('published websites in the dataset'))
  const sample=Number(metric.prev('strong').text().replaceAll(',',''))
  if (metric.length!==1 || !Number.isSafeInteger(sample) || sample<100) throw Error('Missing sample size')

  const country=$('tr[data-country-name="south korea"]')
  if (country.length!==1 || !country.closest('table').find('caption').text().includes('last 12 months'))
    throw Error('Missing annual country data')
  const koreaTotal=visits(country.children('th').next('td').text())
  const kr=korea.find('ol > li').toArray().map(el=>{
    const pct=share($(el).children('span').text())
    return [knownHost($(el).clone().children().remove().end().text().trim()),pct]
  })
  const table=$('table.olw-wv2-ranking-table')
  if (table.length!==1 || !table.find('thead').text().includes('12-month visits')) throw Error('Missing global chart')
  const world=table.find('tbody tr[data-website-name]').slice(0,100).toArray().map((el,i)=>{
    const row=$(el)
    if (Number(row.find('.olw-wv2-rank').text())!==i+1) throw Error('Nonconsecutive global ranks')
    const link=new URL(row.find('th a').attr('href'))
    const domain=bare(link.hostname)
    const name=row.find('.olw-wv2-site-name').text().trim()
    if (!name || link.protocol!=='https:' || link.username || link.password || link.port ||
        !/^[a-z0-9-]+(?:\.[a-z0-9-]+)*\.[a-z]{2,}$/.test(domain)) throw Error('Invalid website identity')
    // Some brands have separate regional domains (e.g. Yandex). Identify by exact host.
    const host=byHost.get(domain)
    if (!host && (i<10 || byName.has(normalize(name)))) throw Error('Unexpected website identity')
    if (host && normalize(brands[host][0])!==normalize(name) && byName.get(normalize(name))!==host)
      throw Error('Website name and host disagree')
    return [host||domain,share(row.find('.olw-wv2-progress-value').text()),visits(row.children('td').eq(2).children('strong').text())]
  })
  validateChart(kr,10)
  validateChart(world,100)
  const globalTotal=world[0][2]*100/world[0][1]
  if (world.some(([,pct,count])=>Math.abs(count*100/globalTotal-pct)>.02) ||
      kr.some(([host,pct])=>world.some(([domain,,count])=>domain===host && koreaTotal*pct/100>count)))
    throw Error('Inconsistent shares and visit totals')
  // A new lower-ranked domain must never introduce a new outbound link.
  // Keep its figures and rank without publishing the unreviewed name or URL.
  for (const [i,row] of world.entries()) {
    if (!Object.hasOwn(brands,row[0])) {
      console.warn('::warning::Review worldwide rank '+(i+1)+' before adding it to ranking-brands.js')
      row[0]=null
    }
  }
  return {period:range,sample,koreaTotal,kr,world}
}
