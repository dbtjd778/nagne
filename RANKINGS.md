# 방문 순위 운영

GitHub Actions의 [Refresh website rankings](https://github.com/dbtjd778/nagne/actions/workflows/refresh-rankings.yml)가 매일 한국 시간 오전 4시 17분에 실행되도록 예약돼 있다. GitHub 대기열에 따라 실제 시작은 늦어질 수 있다. main에서 Run workflow를 누르면 두 자료 모두 즉시 확인한다. 제공처에 이용자의 브라우저 기록이나 검색어를 보내지 않는다.

## 방문 횟수와 비중

[One Little Web, Digital Market Intelligence](https://onelittleweb.com/digital-market-intelligence/popular-websites/)의 공개 보고서에서 동일한 12개월간 한국과 전 세계 상위 10곳을 비교한다. 매일 새 보고서나 정정 자료가 있는지 확인한다. 월평균은 12개월 추정 합계를 12로 나눠 계산한다. 한국은 조사 대상의 한국 내 방문 총합에 사이트별 비중을 곱하므로 반올림으로 서로 다른 순위가 같은 수치로 표시될 수 있다. 세계는 보고서의 사이트별 추정치를 사용한다. 반올림 전 원문 순서를 유지한다.

출처, 추정치 표시와 집계 기간을 유지한다. 전체 파일과 외부 HTML을 배포하지 않는다. 기간, 표본, 두 표와 계산 기준이 함께 바뀐다. 기간 불일치, 누락, 중복, 비정상 수치나 새 브랜드가 감지되면 기존 표를 유지한다. 새 서비스가 진입하면 원본과 공식 주소를 검토한 후 src/data/ranking-brands.js에 추가한다. 외부 HTML의 주소나 이미지를 자동 게재하지 않는다.

## 등록 도메인 인기 순위

[NetAPI 한국](https://netapi.com/top-websites/kr/)과 [세계](https://netapi.com/top-1-mln-websites/)의 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) 공개 CSV를 마지막 반영일로부터 7일 후에 비교한다. 동일하거나 실패하면 다음 날부터 다시 확인한다. 한국 기준월은 파일명에서 읽는다. 1천 행과 100만 행의 연속 순위와 지역별 매칭 수를 검증한다. 등록 주소만 추출하며 상위 도메인 순위를 하위 서비스에 복사하지 않는다.

## 점검과 재시도

1. Node.js 24에서 `npm ci` 후 `npm run rankings:update -- --check-domains`로 두 자료를 확인한다. 운영 자격 증명은 필요하지 않다.
2. 변경된 JSON을 확인하고 `SITE_ENV=production npm run build && SITE_ENV=production npm test`로 검증한다. 날짜만 바뀐 경우 파일을 변경하지 않는다.
3. 자동 실행은 같은 검증을 통과한 변경분만 main에 커밋한다. Netlify가 이를 빌드한다. 충돌하면 강제 푸시 없이 종료한다. 한 자료만 실패하면 다른 자료의 유효한 변경을 먼저 반영한 뒤 실행을 실패로 표시한다.
4. GitHub Actions에서 실패한 단계와 제공처 표를 대조하고 필요 시 파서를 수정한다. 수동 재실행 뒤 [운영 페이지](https://vsites.co.kr/rankings/)와 Netlify의 게시 커밋을 확인한다.
