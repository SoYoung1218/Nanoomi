# Threads API 접근 확인 (2026-11-19)

현재 나누미에 Meta 앱 ID, Threads 사용자 액세스 토큰, 승인된 권한이 구성되어 있지 않습니다. Apple·Threads의 기존 웹 목업 로그인은 유지하며 실제 인증이나 API 검색으로 분류하지 않습니다.

- 본인 게시물 조회: 인증된 Threads 사용자와 `threads_basic` 권한이 필요합니다. 본인의 게시물 목록에서 선택 → 누락 정보 보완 → 기존 나눔 등록 양식 → 동일 `nanumi_giveaways` 테이블로 저장하는 흐름이 연결 대상입니다.
- 공개 검색: `GET /keyword_search`, `threads_basic` + `threads_keyword_search` 및 적절한 사용자 액세스 토큰이 필요합니다. 해당 권한 승인 전에는 인증된 사용자의 본인 게시물만 검색합니다. 승인 후 공개 게시물을 검색할 수 있습니다.
- 한 사용자 기준 최근 24시간 2,200개 쿼리 제한. 키워드·주제 태그를 지원하지만 앱의 공연 회차 ID로 정확하게 검색해 주는 전용 API는 아닙니다. 공연과의 관련 여부는 별도 확인해야 합니다.
- 현재 구현: 직접 작성과 **게시글 내용 붙여넣기**가 같은 등록 양식과 DB 테이블을 사용합니다. 붙여넣기와 예시 목록은 실제 API 호출로 표시하지 않습니다.
- Client Secret / 액세스 토큰은 앱 코드·Git·공개 JSON에 넣지 않습니다. 실제 연동 시 서버 측 OAuth와 토큰 저장 환경이 필요합니다.

공식 문서:
- https://developers.facebook.com/documentation/threads/keyword-search
- https://developers.facebook.com/documentation/threads/retrieve-and-discover-posts/retrieve-posts

권한 문서는 확인했으나, 현재 계정의 승인 상태·토큰 유효성 및 실제 게시물 조회는 Meta 앱 설정 부재로 테스트하지 못했습니다.
