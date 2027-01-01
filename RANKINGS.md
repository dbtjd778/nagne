# 방문 순위 운영

GitHub Actions의 [Refresh website rankings](https://github.com/dbtjd778/nagne/actions/workflows/refresh-rankings.yml)가 매일 한국 시간 오전 4시 17분에 실행되도록 예약돼 있다. GitHub 대기열에 따라 실제 시작은 늦어질 수 있다. main에서 Run workflow를 누르면 세 자료를 모두 확인한다. 제공처에 이용자의 브라우저 기록이나 검색어를 보내지 않는다.

## 월평균과 12개월 합계

[One Little Web, Digital Market Intelligence](https://onelittleweb.com/digital-market-intelligence/popular-websites/)의 공개 보고서에서 동일한 12개월간 한국 상위 10곳과 전 세계 상위 100곳을 비교한다. 매일 새 보고서나 정정 자료가 있는지 확인한다. 월평균은 12개월 추정 합계를 12로 나눈 값이다. 한국은 조사 대상의 한국 내 방문 총합에 사이트별 비중을 곱하므로 반올림으로 순위가 달라도 같은 수치가 나올 수 있다. 세계는 보고서의 사이트별 추정치를 사용한다. 반올림 전 원문 순서를 유지한다.

기간, 표본, 두 표, 계산 기준은 함께 갱신한다. 기간 불일치, 누락, 중복, 비정상 수치나 상위 10곳의 새 브랜드가 감지되면 이전 자료를 유지한다. 세계 11~100위에 처음 등장한 미검토 도메인은 숫자만 유지하고 이름과 링크를 숨긴다. 원문과 공식 주소를 검토한 뒤 src/data/ranking-brands.js에 추가한다. 외부 HTML의 주소나 이미지를 자동 게재하지 않는다.

## 한국 인기 사이트 100곳

[NetAPI 한국](https://netapi.com/top-websites/kr/)과 [세계](https://netapi.com/top-1-mln-websites/)의 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) 공개 CSV를 마지막 반영일로부터 7일 후에 비교한다. 동일하거나 실패하면 다음 날부터 다시 확인한다. 한국 기준월은 파일명에서 읽는다. 1천 행과 100만 행의 연속 순위와 지역별 매칭 수를 검증한다. 검색에는 등록 사이트와 검토한 모든 도메인을 포함한다. 한국 인기 목록은 검토한 도메인 중 상위 100곳이다. 원래 인기 순위를 별도 열에 표시하며 일부 순위는 빠질 수 있다. 인기도로 방문 수를 역산하거나 상위 도메인 순위를 하위 서비스에 복사하지 않는다.

## 한국 단일 월 방문 수 비교

[TrafLens 한국](https://traflens.com/rankings/country/kr)의 공개 요약표를 매일 확인한다. 한국이 주요 시장인 도메인 중 검토된 사이트에 한해 한국 내 한 달 방문 추정치를 비교한다. 원본의 50행, 월, 국내·세계 방문 수와 비율의 일관성, 중복, 급격한 누락을 검사한다. 방문 수 비교의 번호는 이 표 안에서의 순서다. 한국 전체 방문 순위로 해석하거나 12개월 표에 이어 붙이지 않는다. 인기 목록과 정확히 일치하는 주소에만 해당 월 수치를 병기하고 나머지는 ‘—’로 표시한다.

## 점검과 재시도

1. Node.js 24에서 `npm ci` 후 `npm run rankings:update -- --check-domains`로 세 자료를 확인한다. 운영 자격 증명은 필요하지 않다.
2. 변경된 JSON을 확인하고 `SITE_ENV=production npm run build && SITE_ENV=production npm test`로 검증한다. 확인 날짜만 바뀐 경우 파일을 변경하지 않는다.
3. 자동 실행은 검증을 통과한 변경분만 main에 커밋한다. Netlify가 이를 빌드한다. 충돌하면 강제 푸시 없이 종료한다. 한 자료가 실패하면 나머지 유효한 변경을 먼저 반영한 뒤 실행을 실패로 표시한다.
4. GitHub Actions에서 실패한 단계와 제공처 표를 대조하고 필요 시 파서를 수정한다. 수동 재실행 뒤 [운영 페이지](https://vsites.co.kr/rankings/)와 Netlify의 게시 커밋을 확인한다.
