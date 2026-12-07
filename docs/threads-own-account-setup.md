# 내 Threads 나눔글 연결

## 현재 구현

- 나눔 등록 → Threads 글 불러오기 → 내 계정 연결 → 게시글 선택 → 기존 나눔 작성 양식.
- 원문 링크를 새 탭으로 열고, 선택한 글의 내용과 원문 주소를 작성 양식에 전달합니다.
- 게시글을 임의로 공연 회차에 분류하지 않습니다. 등록자가 회차·장소·시간·수량을 확인합니다.
- Meta 앱이 미설정이면 설정 안내를 표시하고 붙여넣기는 계속 사용할 수 있습니다. 예시 글을 실제 내 글처럼 보여주지 않습니다.
- 공연별 공개 목록은 별도 `nanumi_threads_posts` 테이블의 확인된 원문 링크만 읽습니다. 내 계정에서 가져온 글이 자동으로 이 공개 목록에 게시되지는 않습니다.

## Meta 앱 생성 후 필요한 설정

1. https://developers.facebook.com/apps/ 에서 Threads 사용 사례의 앱을 만듭니다.
2. Threads API 설정에서 테스트 계정을 추가하고, 해당 Threads 계정에서 초대를 수락합니다.
3. 앱의 유효한 OAuth 리디렉션 URI에 서버의 `/__nanumi_threads/callback` 주소를 등록합니다. 개발 주소 허용 여부는 Meta 설정을 확인합니다. 허용되지 않으면 HTTPS 개발 서버를 사용합니다.
4. 서버 환경 변수에 다음을 설정합니다. 비밀키는 브라우저 파일이나 Git에 넣지 않습니다.

| 환경 변수 | 값 |
|---|---|
| `THREADS_APP_ID` | Threads 앱 ID |
| `THREADS_APP_SECRET` | Threads 앱 시크릿 |
| `THREADS_REDIRECT_URI` | Meta에 등록한 콜백 주소와 정확히 같은 값 |
| `NANUMI_SUPABASE_ANON_KEY` | 나누미 프로젝트의 공개 anon 키, 앱 로그인 세션 검증용 |

5. 로컬 서버 재시작 후 앱에서 나눔 등록 → Threads 글 불러오기 → 내 Threads 계정 연결을 선택합니다.

`threads_basic`만 요청하고, `GET /me/threads`로 본인 글을 가져옵니다. 권한·실제 API는 Meta 앱 생성과 계정 승인이 완료된 다음 실계정으로 검증해야 합니다.

## 로컬 서버와 배포 구분

`tools/threads-account.cjs`는 로컬 미리보기 어댑터입니다. 로그인 사용자별 토큰은 서버 메모리에만 보관하므로 서버 재시작·토큰 만료 후 다시 연결해야 합니다. 나누미 자체 로그인 유지와는 별개입니다. 배포 시 HTTPS 백엔드에 동일한 라우트를 제공하고 토큰을 암호화해 보관하며 갱신·철회·연결 해제를 구현해야 합니다. GitHub Pages 정적 호스팅만으로는 이 서버 기능을 실행할 수 없습니다.

공식 자료: [Meta Threads API](https://www.postman.com/meta/threads/documentation/dht3nzz/threads-api), [Threads 사용자 게시글](https://developers.facebook.com/documentation/threads/retrieve-and-discover-posts/retrieve-posts).
