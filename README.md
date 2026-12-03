# 나누미 (Nanumi)

콘서트 현장의 팬 굿즈 나눔 정보를 한곳에서 확인하는 모바일 앱입니다.
SNS에 흩어진 나눔 정보를 아티스트·공연 회차별로 모아,
나눔 위치와 남은 수량, 진행 상태를 쉽게 확인할 수 있도록 합니다.

## 주요 기능

- **나눔 탐색**: 아티스트·공연 회차별 나눔 목록 및 상세 정보 조회
- **지도 기반 조회**: 공연장 주변 나눔 위치와 진행 상태 확인
- **나눔 등록·관리**: 굿즈 사진, 장소, 시간 등록 및 남은 수량 수정
- **실시간 갱신**: 작성자가 변경한 수량과 진행 상태를 화면에 반영
- **맞춤 기능**: 관심 아티스트 설정 및 관심 나눔 찜
- **커뮤니티**: 아티스트·공연 정보 추가·수정 요청 및 이용 의견 등록
- **Threads 연동**: 관련 공개 나눔글 조회 및 원문 이동

## 기술 스택

- 앱: Flutter, Dart
- 백엔드: Supabase (Auth, PostgreSQL, Storage, Realtime)
- 지도: Mapbox Maps SDK for Flutter
- 개발 도구: VS Code, Android Studio, Git, GitHub


## 웹 목업 실행

이 브랜치는 HTML·CSS·JavaScript로 구현한 나누미 웹 목업입니다.

```sh
node tools/preview.cjs
```

브라우저에서 `http://127.0.0.1:18083/?onboarding=preview`를 열면 온보딩부터 확인할 수 있습니다.
Supabase 설정은 `auth-config.js`, 스키마 변경은 `supabase/migrations`에 있습니다. 클라이언트에는 공개 키만 사용합니다.

사진 추가·순서 변경·미리보기, 5개 단위 목록 페이지, 사용자 역할과 관심 아티스트, 수량 관리·새로고침을 포함합니다.
`quantity_updated_at`은 서버가 수량 변경 시에만 갱신하며 작성자 권한은 Supabase RLS로 제한합니다.

검사: `node tools/check-post-editor.cjs`, `node tools/check-home-pages.cjs`, `node tools/check-bulk-refresh.cjs`, `node tools/check-logo-fallback.cjs`


## Flutter 평가 기능 구현

실제 Flutter 소스는 [nanumi-flutter](nanumi-flutter/README.md)에 추가했습니다. 기존 웹 목업과 동일한 Supabase 데이터를 사용합니다. 1~3주차 구현·실제 검증 결과 및 남은 제한은 [평가 보고서](docs/evaluation-weeks-1-3.md)에 기록했습니다. 기존 웹 화면과 기능은 유지했습니다.

## 이어서 개발하기

최신 구현 상태, 실제 검증 결과, 남은 작업과 다음 채팅용 프롬프트는 [docs/CONTINUE.md](docs/CONTINUE.md)를 확인하세요. 기존 공개 사이트의 이메일 가입도 새 서버 API 연결 코드로 업데이트해야 합니다.

## 사계절 자료 정리

통합 브랜치는 `theme`입니다. 계절별 이미지·장식은 `themes/spring`, `themes/summer`, `themes/autumn`, `themes/winter`에, 공통 이미지는 `themes/common`에 정리했습니다. 실행 구조와 공통 코드 설명은 [themes/README.md](themes/README.md)를 참고하세요.

### SVG 폴더

저장소 최상위에 흩어져 있던 웹 SVG는 `assets/svg/` 한 폴더로 이동했습니다. 앱 참조 경로도 함께 변경했습니다. Flutter 전용 SVG는 실행 설정에 맞춰 `nanumi-flutter/assets/`에 유지합니다.

### 웹 파일 위치

- `assets/css/`: 화면 스타일
- `assets/js/`: 앱 동작과 연결 설정
- `assets/images/`: WEBP 사진
- `assets/svg/`: SVG 장식과 아이콘

웹 시작 파일은 루트 `index.html`입니다. Flutter 실행 위치는 기존 `nanumi-flutter/`를 유지합니다.

### 기타 파일

- `assets/maps/`: 지도 스타일 JSON
- `downloads/nanumi-svg-assets.zip`: SVG 일괄 다운로드
- `tools/preview.cjs`: 웹 미리보기 서버 (`node tools/preview.cjs`)

최상위에는 시작 파일 `index.html`, 안내 `README.md`, GitHub Pages 설정 `.nojekyll`을 유지합니다.

## 앱 탭에서 웹 목업 로그인

내장 브라우저의 외부 요청이 시간 초과될 때는 다음 로컬 서버를 사용합니다 (Node.js 24 권장).

```sh
node --use-system-ca tools/local-app-server.cjs
```

주소: http://127.0.0.1:18084/

이 서버는 지정된 Supabase 프로젝트의 Auth·REST·Storage 요청만 전달합니다. 인증서 검증을 유지하며, 전달 기능은 이 컴퓨터의 접속에만 허용됩니다. 비밀번호나 토큰을 로그에 기록하지 않습니다. 정적 배포와 Flutter 앱은 기존 Supabase 직접 연결을 사용합니다.

로그인 회귀 검사:

```sh
node tools/verify-auth-session.cjs
```

실제 앱 탭 로그인과 홈 이동은 확인했습니다. 로그아웃 후 재로그인 전체 흐름과 프로필 재조회는 최종 수정 후 실계정 재확인이 필요합니다.