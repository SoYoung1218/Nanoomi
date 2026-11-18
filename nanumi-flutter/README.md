# 나누미 Flutter

기존 나누미 웹 목업과 동일한 Supabase 프로젝트·데이터를 사용하는 Flutter 앱입니다. 기존 웹 소스는 `../nanumi-threads-mockup`에 유지했습니다.

## 실행

Windows의 한글 경로에서 Flutter 셰이더 컴파일러가 충돌하여, 소스는 현재 폴더에 두고 영문 경로 `C:\Temp\nanumi-development`에서 빌드합니다.

```powershell
.\run-local.ps1 -Action test
.\run-local.ps1 -Action web
.\run-local.ps1 -Action apk
```

- Flutter SDK: 이번 작업에서 설치한 `C:\Temp\nanumi-flutter-sdk` (Flutter 3.50.0 / Dart 3.14.0). 다른 SDK는 `FLUTTER_SDK` 환경변수로 지정합니다.
- 웹: http://127.0.0.1:18084/ . `?onboarding=preview`를 붙이면 온보딩을 다시 확인할 수 있습니다.
- 기존 웹 목업: http://127.0.0.1:18083/ . 서로 다른 앱 서버입니다.
- 공개 Supabase URL·Publishable Key·Mapbox public token은 `config/public.json`에 있습니다. 관리자 키·Client Secret은 넣지 않습니다.
- 수정할 Dart 파일은 `lib/` 아래에 있습니다. `pubspec.lock`을 유지해 검증한 패키지 버전을 사용합니다.
- Android application ID / iOS Bundle ID: `kr.nanumi.nanumi`. OAuth 복귀 URI: `kr.nanumi.app://login-callback/`.

## 연결 상태

Supabase의 `nanumi_profiles`, `nanumi_artists`, `nanumi_agencies`, `nanumi_events`, `nanumi_giveaways`, `nanumi_giveaway_feed`, `nanumi_wishes`, `nanumi_requests`를 사용합니다. 관심 아티스트는 기존 앱과 호환되도록 Supabase Auth 사용자 메타데이터 `nanumi_interests`·`nanumi_agencies`에도 저장합니다.

나눔 사진은 기존 `nanumi-giveaways` Storage 버킷을 사용합니다. 실제 Database 저장 성공 뒤에만 등록 완료 화면을 표시합니다. 수량 변경은 남은 수량과 `updated_at` 조건을 함께 보내고 서버 트리거가 `quantity_updated_at`을 갱신합니다.

## 명시적으로 유지한 결정

- 수량 0개와 직접 종료를 **종료**로 통일합니다.
- **기존 5개 단위 페이지 넘김**을 유지합니다. 무한 스크롤로 바꾸지 않습니다.
- 사진은 **물품 → 착장 → 장소**, 같은 유형에서는 사용자가 정한 순서로 표시합니다.
- 전체 수량과 남은 수량은 각각 직접 입력합니다. 수량을 임의로 차감하지 않습니다.
- 네잎클로버 마스코트 원본과 SUIT, 초록색·크림색 디자인을 재사용합니다.

## 외부 설정과 검증 제한

2026-11-19 대시보드 확인 시 Supabase 기본 주소는 `http://localhost:3000`, 허용된 복귀 주소는 `http://127.0.0.1:18081/` 하나였습니다. 새 서버의 OAuth·이메일 인증 복귀에는 기존 주소를 유지하면서 아래 주소를 추가하는 설정이 필요합니다. 설정 변경은 사용자 확인을 기다리고 있습니다.

- `http://127.0.0.1:18083/`
- `http://127.0.0.1:18084/`
- `kr.nanumi.app://login-callback/`

Threads는 실제 Meta 앱·토큰·권한이 없으므로 붙여넣기 경로입니다. 직접 작성과 같은 양식·테이블·상세 화면을 사용하지만 실제 API 가져오기로 표시하지 않습니다. 기존 Apple·Threads 목업은 기존 웹에 남아 있습니다. Apple·Kakao 제공자 설정은 이번 작업에서 임의로 바꾸지 않았습니다.

Flutter의 새 서버 접속 승인과 사진 업로드 승인이 거절되어, 해당 브라우저 화면 검증·실제 Storage 업로드 테스트는 사용자 허용 전까지 중단했습니다. 이메일 인증 메일 수신 및 재로그인은 테스트 이메일과 사용자 인증이 필요합니다. iOS 기기 빌드·실행은 macOS/Xcode 환경에서 별도로 확인해야 합니다.

전체 결과는 `../nanumi-threads-mockup/docs/evaluation-weeks-1-3.md`를 참고하세요.

## 최종 확인 결과

정적 분석 오류·경고 0개, 테스트 9개 통과, 웹·Android 디버그 APK 빌드 성공. APK는 `build/app/outputs/flutter-apk/app-debug.apk`입니다. Android 실기기 실행과 iOS 빌드는 미검증입니다.

Android SDK와 JDK도 원본을 옮기지 않고 `C:\Temp\nanumi-android-sdk`, `C:\Temp\nanumi-jdk17` 영문 경로로 연결했습니다. `run-local.ps1 -Action apk`에 동일한 설정을 반영했습니다.
