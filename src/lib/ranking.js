import { visitCharts, koreaTotal, globalVisits } from '../data/visit-charts.js'

export function estimatedVisits(market,host,scope='monthly') {
  const row=visitCharts[market]?.find(entry=>entry[1]===host)
  if(!row) return null
  const annual=market==='kr' ? koreaTotal*row[2]/100 : globalVisits[host]
  if(!Number.isFinite(annual))return null
  return Math.round(scope==='annual'?annual:annual/12)
}

export function visitLabel(value, locale) {
  if (value==null) return '—'
  if (locale==='en') {
    const billions=value>=1e9
    return new Intl.NumberFormat('en',{maximumFractionDigits:billions?2:0}).format(value/(billions?1e9:1e6))+(billions?'B':'M')
  }
  const suffix={ko:'억 회',ja:'億回',zh:'亿次'}[locale]
  const number=new Intl.NumberFormat(locale,{maximumFractionDigits:value>=1e10?1:2})
  return number.format(value/1e8)+suffix
}

// NetAPI usually ranks a registrable domain. Never pass a parent rank to a subdomain.
export function exactHost(url) {
  return new URL(/^https?:\/\//.test(url) ? url : 'https://'+url).hostname.toLowerCase().replace(/^www\./,'')
}

const normalize = text => text.normalize('NFKC').toLowerCase().replace(/\s+/g,'')
function searchKey(query) {
  const q = normalize(query)
  if (/^https?:\/\//.test(q)) {
    try {return exactHost(q)} catch {return q}
  }
  return q.replace(/^www\./,'').split(/[/?#]/)[0] || q
}

const aliases = {
  YouTube:'유튜브 ユーチューブ 油管', Google:'구글 グーグル 谷歌',
  NAVER:'네이버 ネイバー', ChatGPT:'챗지피티 챗GPT チャットGPT',
  X:'트위터 Twitter ツイッター 推特', Facebook:'페이스북 フェイスブック 脸书',
  Instagram:'인스타그램 インスタグラム', Reddit:'레딧', Gmail:'지메일',
  WhatsApp:'왓츠앱', Wikipedia:'위키백과 ウィキペディア 维基百科'
}

export function findVisits(query) {
  const key=searchKey(query)
  if (!key) return []
  const hits=new Map()
  for(const [market,chart] of Object.entries(visitCharts)){
    chart.forEach(([name,url,share,,ko],index)=>{
      const host=exactHost(url)
      const words=[host,name,ko,aliases[name]].filter(Boolean)
      if(!words.some(word=>normalize(word).includes(key))) return
      if(!hits.has(host)) hits.set(host,{host,url,name,ko,kr:null,world:null})
      hits.get(host)[market]={rank:index+1,share}
    })
  }
  return [...hits.values()].sort((a,b)=>Number(b.host===key)-Number(a.host===key))
}

export function findDomains(items, query, region) {
  const q = searchKey(query)
  const col = region==='kr' ? 1 : 2
  return items.filter(([host,kr,world,labels]) =>
    (!q ? (col===1 ? kr : world) != null : host.includes(q) || normalize(labels).includes(q))
  ).sort((a,b)=>Number(b[0]===q)-Number(a[0]===q) || (a[col]??Infinity)-(b[col]??Infinity) || a[0].localeCompare(b[0]))
}
