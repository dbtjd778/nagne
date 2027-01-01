import { visitPeriod, visitCharts, sample, koreaTotal } from './visit-charts.js'

const lines = {
  heading:['웹사이트 방문 순위','Website traffic rankings','ウェブサイト訪問ランキング','网站访问排行'],
  title:['세계 웹사이트 방문 순위 TOP 100 · 한국 TOP 10 - 사이트 맛집','Top 100 websites worldwide and top 10 in South Korea - Vsites','世界の訪問数トップ100と韓国トップ10 - Vsites','全球网站访问量前100名与韩国前10名 - Vsites'],
  subtitle:['세계 100곳과 한국 10곳의 월평균 방문 횟수와 12개월 합계를 확인하세요. 한국 인기 사이트 100곳은 별도의 도메인 순위로 살펴볼 수 있습니다.','Compare estimated monthly and annual visits for the global top 100 and Korea’s top 10. Explore 100 popular domains in Korea separately.','世界100サイトと韓国10サイトの月平均・年間訪問数を比較。韓国の人気ドメイン100件も別に掲載しています。','对比全球前100名与韩国前10名网站的月均访问次数及12个月总量，另可浏览韩国100个热门域名。'],
  kr:['한국','South Korea','韓国','韩国'],
  world:['전 세계','Worldwide','世界','全球'],
  krTab:['한국 방문','Korea','韓国の訪問数','韩国访问量'],
  worldTab:['세계 방문','Worldwide','世界の訪問数','全球访问量'],
  popular:['한국 인기 목록','Popular in Korea','韓国の人気順','韩国热门'],
  krInfo:['한국의 12개월 방문 통계는 10위까지 공개됩니다.','12-month visit estimates are available for Korea’s top 10.','韓国の12か月間の訪問数は上位10件まで公開されています。','韩国仅公布前10名的12个月访问次数。'],
  popularityTitle:['한국 인기 사이트 100곳','100 popular sites in Korea','韓国の人気サイト100件','韩国100个热门网站'],
  popInfo:['NetAPI 한국 인기 순위에서 검토한 100곳입니다. 방문 수는 TrafLens의 한국 내 월간 추정치이며, ‘—’는 자료가 없는 곳입니다.','100 reviewed sites in NetAPI’s Korean popularity order. Visits are monthly estimates from Korea by TrafLens. A dash means no estimate.','NetAPIの韓国人気順から確認済みの100件を掲載。訪問数はTrafLensによる韓国からの月間推定値です。「—」はデータなしを表します。','从 NetAPI 韩国人气排名中选取100个已审核网站。月访问量采用 TrafLens 的韩国境内估算值，“—”表示暂无数据。'],
  withVisits:['월 방문 수','Monthly visits','月間訪問数','月访问量'],
  allPopular:['인기 순위','Popularity','人気順','人气排名'],
  monthlyTitle:['한국 월 방문 수 비교','Monthly visits from Korea','韓国からの月間訪問数','韩国月访问量对比'],
  monthlyInfo:['한국이 주요 시장인 사이트 중 검토한 {n}곳을 한국 내 월 방문 추정치순으로 정렬했습니다. 번호는 이 표 안에서의 순서입니다.','These {n} reviewed sites have Korea as a leading market. Numbers show their order within this sample by estimated monthly visits from Korea.','韓国が主要市場のサイトから確認済みの{n}件を韓国からの月間推定訪問数順に掲載。番号はこの表内の順序です。','按来自韩国的月访问量估算值排序。编号仅代表这{n}个以韩国为主要市场的已审核网站在本表中的顺序。'],
  monthlyMethod:['TrafLens는 각 사이트의 전 세계 월 방문 추정치에 한국 방문 비중을 곱합니다. 한 달 기준이라 12개월 월평균과 차이가 날 수 있습니다.','TrafLens multiplies estimated worldwide visits for one month by the share from Korea. A single month may differ from the 12-month average.','TrafLensは世界の月間推定訪問数に韓国の割合を掛けて算出します。単月のため12か月の月平均とは異なる場合があります。','TrafLens 将全球月访问量估算值乘以韩国访问占比。单月数据可能与12个月的月均值不同。'],
  krMonthly:['한국 월 방문 수','Korea visits','韓国の月間訪問数','韩国月访问量'],
  popMethod:['웹 이용량과 링크 등으로 매긴 원래 순위를 유지해 일부 순위는 건너뜁니다. 한국이 주요 시장인 사이트에 한해 월 방문 추정치를 대조했습니다.','Source ranks reflect usage and links. Gaps are intentional. Monthly counts cover matched sites where Korea is a major market.','利用状況やリンクに基づく元の順位を表示するため欠番があります。韓国が主要市場のサイトのみ月間推定値を照合しました。','保留按网络使用量、链接等计算的原排名，部分名次不连续。仅匹配韩国为主要市场的网站月访问量。'],
  popShort:['인기 순위','Popularity','人気順位','人气排名'],
  browse:['순위 구간 선택','Choose a range','表示範囲を選択','选择范围'],
  pending:['검토 중','Under review','確認中','审核中'],
  market:['방문 지역','Visitor location','アクセス地域','访问地区'],
  portion:['방문 비중','Visit share','シェア','访问占比'],
  rank:['순위','Rank','順位','排名'],
  monthly:['월평균','Monthly avg.','月平均','月均'],
  annual:['12개월 합계','12 months','12か月合計','12个月合计'],
  visits:['추정 방문 횟수','Est. visits','推定訪問数','预估访问次数'],
  scope:['방문 횟수 기준','Visits period','訪問数の期間','访问统计周期'],
  top3:['상위 3개 사이트','Top 3 websites','上位3サイト','前三名网站'],
  distribution:['방문 비중 분포','Visit distribution','訪問シェアの内訳','访问占比分布'],
  others:['기타 사이트','Other websites','その他のサイト','其他网站'],
  searchShort:['순위 검색','Find a site','順位検索','查询排名'],
  estimate:['추정치','Estimates','推定値','预估'],
  method:['한국은 조사 대상의 12개월 방문 합계 {total}억 회에 사이트별 방문 비중을 곱했습니다. 비중이 반올림된 값이어서 순위가 달라도 추정 횟수가 같을 수 있습니다. 전 세계는 보고서의 사이트별 12개월 추정치를 사용했습니다. 월평균은 각 합계를 12로 나눈 값입니다.','For Korea we multiply {total} billion tracked visits by each site’s share. Rounded shares can give identical estimates for different ranks. Global counts come directly from the report. A monthly average is the 12-month estimate divided by 12.','韓国は対象の総訪問数{total}億回に各サイトのシェアを掛けました。シェアの丸めにより順位が違っても同数になる場合があります。世界は調査元の12か月の推定値を使用。月平均は合計を12で割った値です。','韩国数据按样本总访问量{total}亿次乘以各站占比估算，占比四舍五入后不同名次可能显示相同次数。全球数据采用报告的12个月估算值。月均为总量除以12。'],
  note:['조사 대상 사이트의 지역별 웹 방문 비중 추정치입니다. 한 사람이 여러 번 방문할 수 있어요.','Estimated share of web visits in each market within the sample. Repeat visits count.','調査対象サイトへの地域別の推定訪問シェアです。同じ人の複数回の訪問も含みます。','各地区样本网站的预估访问占比，包含重复访问。'],
  detail:['집계 기준과 출처','Method and source','集計方法と出典','统计方法与来源'],
  analysis:['한국 방문 1위는 {kr}({krShare}%), 세계 1위는 {world}({worldShare}%)입니다. 한국 상위 10곳 중 {common}곳이 세계 100위 안에 들었습니다.','{kr} leads in Korea ({krShare}%) and {world} worldwide ({worldShare}%). Of Korea’s top 10, {common} also rank in the global top 100.','韓国の1位は{kr}（{krShare}%）、世界の1位は{world}（{worldShare}%）です。韓国の上位10サイトのうち{common}件が世界の上位100に入っています。','韩国榜首为 {kr}（{krShare}%），全球榜首为 {world}（{worldShare}%）。韩国前10名中有 {common} 个进入全球前100名。'],
  explanation:['두 표는 같은 12개월 동안 방문이 발생한 지역을 기준으로 정리했습니다. 세계에는 한국이 포함됩니다. 원자료는 {sample}개 사이트를 추적하며, 반올림한 비중이 같아도 원래 순서를 유지합니다.','Both charts use the same 12 months and group visits by visitor location. Worldwide includes Korea. The study tracks {sample} websites. We retain source order for rounded ties.','同じ12か月の訪問元地域で集計し、世界には韓国も含みます。対象は{sample}サイト。丸めた値が同じでも元の順位を使います。','两张表按同一时期的访客所在地统计，全球包含韩国。研究追踪 {sample} 个网站，四舍五入后占比相同时保留原排名。'],
  lookup:['사이트 순위 검색','Find a website’s rank','サイトの順位を検索','搜索网站排名'],
  topMatches:['방문 순위','Visit rankings','訪問数ランキング','访问量排名'],
  index:['도메인 인기 순위','Domain popularity','ドメインの人気順位','域名人气排名'],
  outside:['공개 범위 밖','Not listed','掲載範囲外','未上榜'],
  siteName:['사이트','Website','サイト','网站'],
  place:['{n}위','#{n}','{n}位','第{n}名'],
  intro:['NetAPI가 웹 이용·링크 등 여러 신호로 계산한 도메인 순위입니다. 위 방문 비중과 집계 방식이 달라요.','NetAPI combines web usage, links and other signals. This domain score uses a different method from the visit charts above.','NetAPIの利用状況やリンクなどを組み合わせたドメイン順位です。上の訪問シェアとは集計方法が異なります。','NetAPI 综合网络使用、链接等信号评估域名热度，统计方式与上方访问占比不同。'],
  domain:['사이트 이름 또는 도메인 검색','Find a site or domain','サイト名・ドメインで検索','搜索网站名称或域名'],
  order:['정렬 기준','Sort by','並べ替え','排序方式'],
  sortKr:['한국 순위순','Korea rank','韓国順','韩国排名'],
  sortWorld:['세계 순위순','Global rank','世界順','全球排名'],
  site:['도메인','Domain','ドメイン','域名'],
  noRank:['자료 없음','No data','データなし','无数据'],
  nothing:['일치하는 도메인이 없습니다.','No matching domains.','該当するドメインはありません。','没有匹配的域名。'],
  more:['더 보기','Show more','もっと見る','查看更多'],
  matching:['등록 사이트와 검토한 도메인을 한국 상위 1천 곳과 세계 상위 100만 곳에서 찾았습니다. 하위 도메인에는 상위 도메인의 순위를 붙이지 않았습니다. ‘—’는 해당 목록에서 순위를 확인할 수 없다는 뜻입니다.','We match directory and reviewed domains against Korea’s top 1,000 and the global top million. Subdomains never inherit a parent’s rank. A dash means no matching rank.','登録・確認済みドメインを韓国上位1,000件と世界上位100万件に照合。サブドメインに親の順位は付けません。該当なしは「—」で表示します。','对照韩国前 1,000 和全球前 100 万，仅匹配收录和已审核的域名，子域名不计入主域名排名。“—”表示查无匹配排名。'],
  asof:['자료 확인일','Retrieved','確認日','查询日期'],
  source:['출처','Source','出典','来源'],
  month:['한국 트래픽 기준월','Korean traffic month','韓国の利用データ','韩国流量月份'],
  open:['새 탭에서 열기','Open in a new tab','新しいタブで開く','在新标签页打开'],
  selected:['검토한 도메인 발췌','Selected domains','確認済みドメインを抜粋','精选域名'],
}
export function rankText(locale){
  const i = ['ko','en','ja','zh'].indexOf(locale)
  const {kr,world}=visitCharts
  const name=([brand,,,,ko])=>locale==='ko' && ko ? ko : brand
  const tokens={
    kr:name(kr[0]),world:name(world[0]),krShare:kr[0][2],worldShare:world[0][2],
    common:kr.filter(row=>world.some(other=>other[1]===row[1])).length,
    sample:sample.toLocaleString(locale),
    total:(koreaTotal/(locale==='en'?1e9:1e8)).toLocaleString(locale,{maximumFractionDigits:4}),
  }
  const text=Object.fromEntries(Object.entries(lines).map(([key,values])=>
    [key,values[i].replace(/\{(\w+)\}/g,(_,token)=>tokens[token]??'{'+token+'}')]))
  const month=new Intl.DateTimeFormat(locale,{year:'numeric',month:locale==='en'?'short':'long',timeZone:'UTC'})
  text.period=visitPeriod.map(value=>month.format(new Date(value+'-01T00:00:00Z'))).join(' – ')
  return text
}
