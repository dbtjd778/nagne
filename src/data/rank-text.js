import { visitPeriod, visitCharts, sample, koreaTotal } from './visit-charts.js'

const lines = {
  heading:['웹사이트 방문 순위','Website traffic rankings','ウェブサイト訪問ランキング','网站访问排行'],
  title:['한국·전 세계 웹사이트 방문 순위 TOP 10 - 사이트 맛집','Top 10 websites in South Korea and worldwide - Vsites','韓国と世界の訪問数トップ10 - Vsites','韩国与全球网站访问量前十名 - Vsites'],
  subtitle:['한국과 전 세계에서 가장 많이 방문한 사이트 10곳을 비교해 보세요.','Compare the ten most visited websites in South Korea and worldwide.','韓国と世界でアクセスの多いサイトを上位10件ずつ比較できます。','对比韩国和全球访问量最高的十个网站。'],
  kr:['한국','South Korea','韓国','韩国'],
  world:['전 세계','Worldwide','世界','全球'],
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
  method:['한국은 조사 대상의 12개월 방문 합계 {total}억 회에 사이트별 방문 비중을 곱했습니다. 공개된 비중을 반올림해 실제 순위가 달라도 계산 결과가 같을 수 있습니다. 전 세계는 보고서의 사이트별 12개월 추정치를 사용했습니다. 월평균은 각 합계를 12로 나눈 값입니다.','For Korea we multiply {total} billion tracked visits by each site’s share. Rounded shares can give identical estimates for different ranks. Global counts come directly from the report. A monthly average is the 12-month estimate divided by 12.','韓国は対象の総訪問数{total}億回に各サイトのシェアを掛けました。シェアの丸めにより順位が違っても同数になる場合があります。世界は調査元の12か月の推定値を使用。月平均は合計を12で割った値です。','韩国数据按样本总访问量{total}亿次乘以各站占比估算，占比四舍五入后不同名次可能显示相同次数。全球数据采用报告的12个月估算值。月均为总量除以12。'],
  note:['조사 대상 사이트의 지역별 웹 방문 비중 추정치입니다. 한 사람이 여러 번 방문할 수 있어요.','Estimated share of web visits in each market within the sample. Repeat visits count.','調査対象サイトへの地域別の推定訪問シェアです。同じ人の複数回の訪問も含みます。','各地区样本网站的预估访问占比，包含重复访问。'],
  detail:['집계 기준과 출처','Method and source','集計方法と出典','统计方法与来源'],
  analysis:['한국 1위는 {kr}({krShare}%), 세계 1위는 {world}({worldShare}%)입니다. 두 지역 모두 상위 10위에 든 사이트는 {common}곳입니다.','{kr} leads in Korea ({krShare}%) and {world} worldwide ({worldShare}%). Sites in both top tens: {common}.','韓国の1位は{kr}（{krShare}%）、世界の1位は{world}（{worldShare}%）です。両方の上位10位に入ったのは{common}サイトです。','韩国榜首为 {kr}（{krShare}%），全球榜首为 {world}（{worldShare}%）。两个榜单中有 {common} 个共同入榜的网站。'],
  explanation:['두 표는 같은 12개월 동안 방문이 발생한 지역을 기준으로 정리했습니다. 세계에는 한국이 포함됩니다. 원자료는 {sample}개 사이트를 추적하며, 반올림한 비중이 같아도 원래 순서를 유지합니다.','Both charts use the same 12 months and group visits by visitor location. Worldwide includes Korea. The study tracks {sample} websites. We retain source order for rounded ties.','同じ12か月の訪問元地域で集計し、世界には韓国も含みます。対象は{sample}サイト。丸めた値が同じでも元の順位を使います。','两张表按同一时期的访客所在地统计，全球包含韩国。研究追踪 {sample} 个网站，四舍五入后占比相同时保留原排名。'],
  lookup:['사이트 순위 검색','Find a website’s rank','サイトの順位を検索','搜索网站排名'],
  topMatches:['방문 순위 TOP 10','Top 10 by visits','訪問数トップ10','访问量前十名'],
  index:['등록 도메인 인기 순위','Listed domain popularity','掲載ドメインの人気順位','已收录域名人气排名'],
  outside:['상위 10위 밖','Outside the top 10','トップ10圏外','未进前十'],
  siteName:['사이트','Website','サイト','网站'],
  place:['{n}위','#{n}','{n}位','第{n}名'],
  intro:['NetAPI가 웹 이용·링크 등 여러 신호로 계산한 도메인 순위입니다. 위 방문 비중과 집계 방식이 달라요.','NetAPI combines web usage, links and other signals. This domain score uses a different method from the visit charts above.','NetAPIの利用状況やリンクなどを組み合わせたドメイン順位です。上の訪問シェアとは集計方法が異なります。','NetAPI 综合网络使用、链接等信号评估域名热度，统计方式与上方访问占比不同。'],
  domain:['사이트 이름 또는 도메인 검색','Find a site or domain','サイト名・ドメインで検索','搜索网站名称或域名'],
  order:['정렬 기준','Sort by','並べ替え','排序方式'],
  sortKr:['한국 순위순','Korea rank','韓国順','韩国排名'],
  sortWorld:['세계 순위순','Global rank','世界順','全球排名'],
  site:['도메인','Domain','ドメイン','域名'],
  noRank:['자료 없음','No data','データなし','无数据'],
  nothing:['일치하는 등록 사이트가 없습니다.','No matching sites in the directory.','該当する掲載サイトはありません。','没有匹配的收录网站。'],
  more:['더 보기','Show more','もっと見る','查看更多'],
  matching:['한국 상위 1천·세계 상위 100만과 등록 주소를 대조했습니다. 하위 도메인에는 상위 도메인의 순위를 붙이지 않았습니다. ‘—’는 해당 목록에서 순위를 확인할 수 없다는 뜻입니다.','We match listed domains against Korea’s top 1,000 and the global top million. Subdomains never inherit a parent’s rank. A dash means no matching rank.','韓国上位1,000件と世界上位100万件に照合。サブドメインに親の順位は付けません。該当なしは「—」で表示します。','对照韩国前 1,000 和全球前 100 万，仅匹配收录域名，子域名不计入主域名排名。“—”表示查无匹配排名。'],
  asof:['자료 확인일','Retrieved','確認日','查询日期'],
  source:['출처','Source','出典','来源'],
  month:['한국 트래픽 기준월','Korean traffic month','韓国の利用データ','韩国流量月份'],
  open:['새 탭에서 열기','Open in a new tab','新しいタブで開く','在新标签页打开'],
  selected:['등록 도메인만 발췌','Filtered to directory domains','掲載ドメインのみ抜粋','仅摘录已收录域名']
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
