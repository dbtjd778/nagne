import snapshot from './visit-snapshot.json' with {type:'json'}
import { brands } from './ranking-brands.js'

export const visitSource='https://onelittleweb.com/digital-market-intelligence/popular-websites/'
export const {period:visitPeriod, sample, koreaTotal, snapshot:visitUpdated}=snapshot
export const globalVisits=Object.fromEntries(snapshot.world.filter(([host])=>host).map(([host,,visits])=>[host,visits]))
function displayRows(rows) {
  return rows.map(([host,share])=>{
    const [name,icon,ko]=host ? brands[host] : []
    return [name,host,share,icon,ko]
  })
}
export const visitCharts={kr:displayRows(snapshot.kr),world:displayRows(snapshot.world)}
