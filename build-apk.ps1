# Barberly Android Build Helper Script
Write-Host "========================================" -ForegroundColor Cyan
Write-Host " Barberly - Android APK Build Assistant" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan

# 1. Build web app
Write-Host "`n[1/3] Building Web Assets..." -ForegroundColor Yellow
& pnpm.cmd run build
if ($LASTEXITCODE -ne 0) {
    Write-Host "Web build failed! Please check Vite output." -ForegroundColor Red
    exit 1
}

# 2. Sync native Android project
Write-Host "`n[2/3] Syncing with Android native container..." -ForegroundColor Yellow
& npx.cmd cap sync android
if ($LASTEXITCODE -ne 0) {
    Write-Host "Capacitor sync failed!" -ForegroundColor Red
    exit 1
}

# 3. Check for Android SDK / Gradle
Write-Host "`n[3/3] Checking Gradle and Android SDK..." -ForegroundColor Yellow
$javaCmd = Get-Command java -ErrorAction SilentlyContinue

if ($null -eq $javaCmd) {
    Write-Host "`n[Notice] Java JDK / Android SDK not detected in system PATH." -ForegroundColor DarkYellow
    Write-Host "To build the APK locally, you can:" -ForegroundColor White
    Write-Host " 1. Open the './android' folder in Android Studio and click: Build -> Build Bundle(s) / APK(s) -> Build APK(s)" -ForegroundColor Green
    Write-Host " 2. Or push to your GitHub repo to have GitHub Actions build and download Barberly.apk automatically." -ForegroundColor Green
} else {
    Write-Host "Java detected: $($javaCmd.Source). Running Gradle assembleDebug..." -ForegroundColor Green
    Push-Location android
    .\gradlew.bat assembleDebug
    Pop-Location
    if (Test-Path "android\app\build\outputs\apk\debug\app-debug.apk") {
        Write-Host "`nSUCCESS! APK generated at:" -ForegroundColor Green
        Write-Host "android\app\build\outputs\apk\debug\app-debug.apk" -ForegroundColor Cyan
    }
}

