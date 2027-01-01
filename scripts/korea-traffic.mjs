import { load } from 'cheerio'
import { brands } from '../src/data/ranking-brands.js'

// The country table covers domains where Korea is a leading market.
// Match only its domestic column to reviewed sites, never extrapolate from rank.
export function koreaEstimates(html,previous,today) {
  const $=load(html)
  const title=$('title').text()
  const parts=/^Top Websites in South Korea \(([A-Za-z]+) (\d{4})\) \| TrafLens$/.exec(title)
  const number='January February March April May June July August September October November December'.split(' ').indexOf(parts?.[1])+1
  const month=parts?.[2]+'-'+String(number).padStart(2,'0')
  if (!number || month>=today.slice(0,7) || (previous && (previous.month>month || previous.snapshot>today)))
    throw Error('Invalid Korean estimate period')
  const table=$('table').filter((_,el)=>$(el).find('thead th').toArray().map(th=>$(th).text().trim()).join('|')==='#|Website|Country share|Local visits|Worldwide')
  const rows=table.find('tbody tr')
  if (table.length!==1 || rows.length!==50) throw Error('Missing Korean estimates')
  const included=new Set(Object.keys(brands).map(host=>host.replace(/^www\./,'')))
  const seen=new Set(), counts={}
  let last=Infinity
  for (const [i,row] of rows.toArray().entries()) {
    const domain=$(row).find('th').text().trim().toLowerCase().replace(/^www\./,'')
    const cells=$(row).children('td')
    const read=n=>Number(cells.eq(n).attr('title')?.replaceAll(',',''))
    const share=Number(cells.eq(1).text().split('%')[0])
    const local=read(2),global=read(3)
    if (!domain || seen.has(domain) || Number(cells.eq(0).text())!==i+1 ||
        !Number.isSafeInteger(local) || !Number.isSafeInteger(global) ||
        local<1 || local>global || local>last || !Number.isFinite(share) ||
        Math.abs(100*local/global-share)>.02) throw Error('Invalid monthly visits at row '+(i+1))
    last=local
    seen.add(domain)
    if (included.has(domain)) counts[domain]=local
  }
  if (!Object.keys(counts).length || (previous && Object.keys(counts).length<Object.keys(previous.counts).length*.65))
    throw Error('Korean estimate coverage fell unexpectedly')
  return {month,counts}
}
