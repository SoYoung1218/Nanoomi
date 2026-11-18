param([ValidateSet('web','test','apk')][string]$Action='web')
$ErrorActionPreference='Stop'
$projectRoot=$PSScriptRoot
$buildLink='C:\Temp\nanumi-development'
if(Test-Path -LiteralPath $buildLink){
 $existingTarget=@((Get-Item -LiteralPath $buildLink).Target)[0]
 if([IO.Path]::GetFullPath($existingTarget) -ne [IO.Path]::GetFullPath($projectRoot)){
  $digest=[Security.Cryptography.SHA256]::Create()
  $suffix=([BitConverter]::ToString($digest.ComputeHash([Text.Encoding]::UTF8.GetBytes($projectRoot)))).Replace('-','').Substring(0,8)
  $digest.Dispose()
  $buildLink="C:\Temp\nanumi-development-$suffix"
 }
}
$sdkPath=if($env:FLUTTER_SDK){$env:FLUTTER_SDK}else{'C:\Temp\nanumi-flutter-sdk'}
if(!(Test-Path "$sdkPath\bin\flutter.bat")){throw 'Flutter SDK 경로를 FLUTTER_SDK 환경변수로 지정해 주세요.'}
if(!(Test-Path $buildLink)){New-Item -ItemType Junction -Path $buildLink -Target $projectRoot | Out-Null}
$linkedTarget=@((Get-Item -LiteralPath $buildLink).Target)[0]
if([IO.Path]::GetFullPath($linkedTarget) -ne [IO.Path]::GetFullPath($projectRoot)){throw 'C:\Temp\nanumi-development가 다른 프로젝트에 연결되어 있어요. 연결 경로를 확인해 주세요.'}
$env:PUB_CACHE='C:\Temp\nanumi-pub-cache'
# Use Windows' existing trusted root store; TLS certificate verification stays enabled.
$env:JAVA_TOOL_OPTIONS='-Djavax.net.ssl.trustStoreType=Windows-ROOT -Djavax.net.ssl.trustStore=NONE -Dfile.encoding=UTF-8'
$javaPath=Join-Path $env:USERPROFILE '.jdks\ms-17.0.18'
if(Test-Path $javaPath){$env:JAVA_HOME=$javaPath}
if($Action -eq 'apk'){
 $sdkTarget=Join-Path $env:LOCALAPPDATA 'Android\Sdk'
 if(!(Test-Path C:\Temp\nanumi-android-sdk)){New-Item -ItemType Junction -Path C:\Temp\nanumi-android-sdk -Target $sdkTarget | Out-Null}
 if(!(Test-Path C:\Temp\nanumi-jdk17)){New-Item -ItemType Junction -Path C:\Temp\nanumi-jdk17 -Target $javaPath | Out-Null}
 $env:ANDROID_HOME='C:\Temp\nanumi-android-sdk'
 $env:ANDROID_SDK_ROOT='C:\Temp\nanumi-android-sdk'
 $env:JAVA_HOME='C:\Temp\nanumi-jdk17'
}
Push-Location $buildLink
try{
 & "$sdkPath\bin\flutter.bat" pub get
 if($LASTEXITCODE -ne 0){throw '패키지를 설치하지 못했어요.'}
 if($Action -eq 'test'){
  & "$sdkPath\bin\flutter.bat" analyze
  if($LASTEXITCODE -ne 0){throw '정적 분석 실패'}
  & "$sdkPath\bin\flutter.bat" test
 }elseif($Action -eq 'apk'){
  & "$sdkPath\bin\flutter.bat" build apk --debug --dart-define-from-file=config/public.json
 }else{
  & "$sdkPath\bin\flutter.bat" build web --dart-define-from-file=config/public.json --no-wasm-dry-run
  if($LASTEXITCODE -ne 0){throw '웹 빌드 실패'}
  $listener=Get-NetTCPConnection -LocalPort 18084 -State Listen -ErrorAction SilentlyContinue | Select-Object -First 1
  if($listener){
   $serverProcess=Get-CimInstance Win32_Process -Filter "ProcessId=$($listener.OwningProcess)"
   if($serverProcess.CommandLine -and $serverProcess.CommandLine.Contains($buildLink)){
    Write-Host '빌드가 반영됐어요. 기존 http://127.0.0.1:18084/ 창을 새로고침해 주세요.'
    return
   }
   throw '다른 프로젝트가 18084 포트를 사용하고 있어요. 해당 서버를 종료한 뒤 실행해 주세요.'
  }
  node (Join-Path $buildLink 'tools\serve-web.cjs')
 }
 if($LASTEXITCODE -ne 0){throw '실행에 실패했어요. 위 오류를 확인해 주세요.'}
}finally{Pop-Location}
