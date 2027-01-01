import { readFile, writeFile, rename, mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { setTimeout as wait } from 'node:timers/promises'
import { isDeepStrictEqual } from 'node:util'
import { visitSource } from '../src/data/visit-charts.js'
import { koreaEstimates } from './korea-traffic.mjs'
import { parseReport } from './visit-report.mjs'
import { updateDomains } from './update-domain-rankings.mjs'

const today=new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Seoul'}).format(new Date())
const readJSON=async path=>JSON.parse(await readFile(path,'utf8'))

async function download(url,limit) {
  for (let i=0;i<3;i++) {
    try {
      const response=await fetch(url,{signal:AbortSignal.timeout(60000),redirect:'error',
        headers:{'User-Agent':'Vsites/1.0 (+https://vsites.co.kr/rankings/)'}})
      if (response.status!==200) throw Error('HTTP '+response.status+' at '+url)
      let size=0
      const chunks=[]
      for await (const chunk of response.body) {
        size+=chunk.length
        if (size>limit) throw Error('Oversized response')
        chunks.push(chunk)
      }
      return {body:Buffer.concat(chunks),headers:response.headers}
    } catch (err) {
      if (i===2) throw err
      await wait(2000*(i+1))
    }
  }
}

async function refreshVisits() {
  const file='src/data/visit-snapshot.json'
  const {snapshot,...previous}=await readJSON(file)
  if (snapshot>today) throw Error('Refusing older snapshot')
  const {body}=await download(visitSource,6_000_000)
  const next=parseReport(body.toString('utf8'),previous,today)
  if (isDeepStrictEqual(previous,next)) {
    console.log('Visits unchanged through',next.period[1])
    return
  }
  await writeFile(file+'.next',JSON.stringify({snapshot:today,...next},null,2)+'\n')
  await rename(file+'.next',file)
  console.log('Updated visit rankings and estimates through',next.period[1])
}

async function refreshDomains() {
  const previous=await readJSON('src/data/domain-rankings.json')
  const days=(Date.parse(today)-Date.parse(previous.snapshot))/86400000
  if (!Number.isInteger(days) || days<0) throw Error('Invalid retrieval date')
  if (days<7 && !process.argv.includes('--check-domains')) {
    console.log('Domain rankings not yet due, last updated',previous.snapshot)
    return
  }
  const kr=await download('https://netapi.com/top-websites/kr/download/',250_000)
  const match=kr.headers.get('content-disposition')?.match(/netapi-top-websites-kr-(\d{4})_(\d{2})\.csv/)
  if (!match) throw Error('Missing Korean traffic month')
  const world=await download('https://netapi.com/netapi_top1mln.csv?source=web',50_000_000)
  const modified=Date.parse(world.headers.get('last-modified'))
  if (!Number.isFinite(modified) || modified<Date.parse(previous.snapshot)-86400000 || modified>Date.now()+3600000)
    throw Error('Stale or invalid global file')
  const dir=await mkdtemp(join(tmpdir(),'vsites-ranks-'))
  try {
    const a=join(dir,'kr.csv'), b=join(dir,'world.csv')
    await writeFile(a,kr.body)
    await writeFile(b,world.body)
    await updateDomains(a,b,today,match[1]+'-'+match[2])
  } finally {
    await rm(dir,{recursive:true,force:true})
  }
}

async function refreshKoreanCounts() {
  const file='src/data/korean-monthly.json'
  const previous=await readJSON(file)
  const {body}=await download('https://traflens.com/rankings/country/kr',3_000_000)
  const next=koreaEstimates(body.toString('utf8'),previous,today)
  if (next.month===previous.month && isDeepStrictEqual(next.counts,previous.counts)) {
    console.log('Korean estimates unchanged',next.month,Object.keys(next.counts).length)
    return
  }
  await writeFile(file+'.next',JSON.stringify({snapshot:today,...next},null,2)+'\n')
  await rename(file+'.next',file)
  console.log('Updated Korean estimates',next.month,Object.keys(next.counts).length)
}

// Each source is validated and atomically replaced on its own. A failed source
// should remain visible in Actions even if the other source can be published.
for (const refresh of [refreshVisits,refreshDomains,refreshKoreanCounts]) {
  try { await refresh() }
  catch (error) {
    console.error(refresh.name+' failed, keeping the previous data.',error.message)
    process.exitCode=1
  }
}
