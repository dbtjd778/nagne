// NetAPI CC BY 4.0. Keep only domains we already list. Do not publish the raw feeds.
import { createReadStream } from 'node:fs'
import { readFile, writeFile, rename } from 'node:fs/promises'
import { createInterface } from 'node:readline'
import { allSites } from '../src/data/sites.js'
import { exactHost } from '../src/lib/ranking.js'
const hosts = new Set(allSites.map(site => exactHost(site.url)))
async function readRanks(file, column, length) {
  const rows = createInterface({ input: createReadStream(file), crlfDelay: Infinity })
  let index = 0
  const hits = new Map()
  for await (const line of rows) {
    if (index===0 && line.replace(/^\uFEFF/,'')===column+',Domain') { index++; continue }
    const [rank,domain,extra] = line.split(',')
    if (!index || +rank !== index || !domain || extra!==undefined) throw Error('Invalid or unordered file at row '+index)
    if (hosts.has(domain)) {
      if (hits.has(domain)) throw Error('Duplicate entry '+domain)
      hits.set(domain,index)
    }
    index++
  }
  if (index!==length+1 || hits.size===0) throw Error('Incomplete list, keeping previous snapshot')
  return hits
}

export async function updateDomains(krFile, worldFile, snapshot, krMonth) {
  if (!krFile || !worldFile || !/^\d{4}-\d\d-\d\d$/.test(snapshot) || !/^\d{4}-\d\d$/.test(krMonth)
      || new Date(snapshot).toISOString().slice(0,10)!==snapshot || krMonth>snapshot.slice(0,7) || !/^\d{4}-(0[1-9]|1[0-2])$/.test(krMonth)) {
    throw Error('Invalid NetAPI inputs or reporting dates')
  }
  const [kr,world] = await Promise.all([readRanks(krFile,'NetAPI_Rank_KR',1000), readRanks(worldFile,'NetAPI_Rank',1000000)])
  const records = [...hosts].filter(h=>kr.has(h)||world.has(h)).sort().map(h=>[h,kr.get(h)??null,world.get(h)??null])
  const file='src/data/domain-rankings.json'
  const previous=await readFile(file,'utf8').then(JSON.parse).catch(e=>{if(e.code!=='ENOENT')throw e})
  if (previous && (previous.snapshot>snapshot || previous.krMonth>krMonth ||
      kr.size<previous.records.filter(r=>r[1]).length*0.8 || world.size<previous.records.filter(r=>r[2]).length*0.8)) throw Error('Review date or coverage regression')
  if (previous?.krMonth===krMonth && JSON.stringify(previous.records)===JSON.stringify(records)) {
    console.log('Domain rankings unchanged',kr.size,world.size)
    return
  }
  await writeFile(file+'.next', JSON.stringify({snapshot,krMonth,records})+'\n')
  await rename(file+'.next',file)
  console.log({catalogue:allSites.length,matchedDomains:records.length,korea:kr.size,world:world.size})
}
