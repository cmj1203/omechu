-- 공개 키 요청은 3초에 끊겨요. 가게가 많은 곳을 처음 찾거나 5km까지 넓혀 찾으면 디스크에서 읽느라 3초를 넘겨
-- 가게 검색·메뉴 검색 목록이 실패했어요(12-03 서울시청 5km 5번 모두 실패, 부평·부산 서면은 첫 호출 실패).
-- 앱은 8초까지 기다리니 이 함수만 7초까지 돌게 해요. PostgREST 가 함수에 적힌 statement_timeout 을 요청마다 적용해요.
alter function public.nearby_places(double precision, double precision, integer, text[], text[], text[], text[], text, text[])
  set statement_timeout = '7s';
