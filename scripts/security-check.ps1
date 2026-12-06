# Проверки Supabase в обход интерфейса: прямые запросы к PostgREST
# с токенами трёх тестовых пользователей.
#
# Запуск (PowerShell, из корня проекта):
#   powershell -ExecutionPolicy Bypass -File .\scripts\security-check.ps1
#
# Скрипт спросит email и пароль для tourist1, tourist2 и admin. Пароли
# не печатаются, не сохраняются и не попадают в файл с ответами.
#
# Результат: C:\Temp\opencode\security-transcript.md

param(
  [string]$OutFile = "C:\Temp\opencode\security-transcript.md"
)

$ErrorActionPreference = "Stop"

try { [Net.ServicePointManager]::SecurityProtocol = [Net.ServicePointManager]::SecurityProtocol -bor [Net.SecurityProtocolType]::Tls12 } catch {}

$envFile = Join-Path $PSScriptRoot "..\.env.local"
if (-not (Test-Path $envFile)) {
  throw "Не найден .env.local в корне проекта."
}

$envLines = Get-Content $envFile
$url = ($envLines | Where-Object { $_ -match "^NEXT_PUBLIC_SUPABASE_URL=" }) -replace "^NEXT_PUBLIC_SUPABASE_URL=", ""
$key = ($envLines | Where-Object { $_ -match "^NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=" }) -replace "^NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=", ""
$url = $url.Trim().TrimEnd("/")
$key = $key.Trim()

if (-not $url -or -not $key) {
  throw "В .env.local нет NEXT_PUBLIC_SUPABASE_URL или NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY."
}

$script:lines = New-Object System.Collections.Generic.List[string]

function Add-Line([string]$text) {
  $script:lines.Add($text)
  Write-Host $text
}

function Read-Password {
  param([string]$Label)
  $secure = Read-Host $Label -AsSecureString
  $ptr = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($secure)
  try {
    return [Runtime.InteropServices.Marshal]::PtrToStringBSTR($ptr)
  }
  finally {
    [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($ptr)
  }
}

function Get-Token {
  param([string]$Label)
  Write-Host ""
  $email = Read-Host "$Label — email"
  $password = Read-Password "$Label — пароль"
  $body = @{ email = $email; password = $password } | ConvertTo-Json -Compress
  try {
    $response = Invoke-RestMethod -Method Post `
      -Uri "$url/auth/v1/token?grant_type=password" `
      -Headers @{ apikey = $key; "Content-Type" = "application/json" } `
      -Body $body -TimeoutSec 30
    return $response.access_token
  }
  catch {
    throw "Не удалось войти как $Label. Проверьте email и пароль."
  }
}

function Invoke-Check {
  param(
    [string]$Id,
    [string]$Title,
    [string]$Method,
    [string]$Path,
    [string]$Token,
    $Body
  )

  $headers = @{
    apikey         = $key
    "Content-Type" = "application/json"
    Prefer         = "return=representation"
  }
  if ($Token) {
    $headers["Authorization"] = "Bearer $Token"
  }

  $request = @{
    Method          = $Method
    Uri             = "$url/rest/v1/$Path"
    Headers         = $headers
    UseBasicParsing = $true
    TimeoutSec      = 30
  }

  $json = $null
  if ($null -ne $Body) {
    $json = $Body | ConvertTo-Json -Compress -Depth 5
    $request["Body"] = $json
  }

  $status = 0
  $text = ""
  try {
    $response = Invoke-WebRequest @request
    $status = [int]$response.StatusCode
    $text = [string]$response.Content
  }
  catch {
    $text = [string]$_.ErrorDetails.Message
    $response = $_.Exception.Response
    if ($response) {
      $status = [int]$response.StatusCode
      if (-not $text -and $response.Content) {
        $text = $response.Content.ReadAsStringAsync().GetAwaiter().GetResult()
      }
      if (-not $text -and $response.GetResponseStream) {
        $reader = New-Object System.IO.StreamReader($response.GetResponseStream())
        $text = $reader.ReadToEnd()
      }
    }
    if (-not $status) {
      $status = -1
    }
    if (-not $text) {
      $text = $_.Exception.Message
    }
  }

  if ($text.Length -gt 400) {
    $text = $text.Substring(0, 400) + "…"
  }

  Add-Line "### $Id. $Title"
  Add-Line ""
  Add-Line '```text'
  Add-Line "$Method /rest/v1/$Path"
  if ($json) { Add-Line "Тело: $json" }
  Add-Line "Статус: $status"
  Add-Line "Ответ: $text"
  Add-Line '```'
  Add-Line ""

  $parsed = $null
  try {
    if ($text) { $parsed = $text | ConvertFrom-Json }
  }
  catch {
    $parsed = $null
  }

  return [pscustomobject]@{
    Status = $status
    Text   = $text
    Json   = $parsed
  }
}

Add-Line "# Проверки в обход интерфейса"
Add-Line ""
Add-Line "Дата запуска: $(Get-Date -Format 'dd.MM.yyyy HH:mm')"
Add-Line ""
Add-Line "Проект: $url"
Add-Line ""
Add-Line 'Пароли в файл не записываются. В заголовках были только publishable-ключ и токен пользователя.'
Add-Line ""

Write-Host "Введите учётные данные трёх тестовых пользователей."

$tourist1Token = Get-Token "tourist1"
$tourist2Token = Get-Token "tourist2"
$adminToken = Get-Token "admin"

$tourist1 = Invoke-Check "0.1" "Кто я: tourist1" "GET" "profiles?select=id,full_name,role" $tourist1Token $null
$tourist1Rows = @($tourist1.Json)
$tourist1Id = $null
if ($tourist1Rows.Count -gt 0) { $tourist1Id = $tourist1Rows[0].id }

Invoke-Check "0.2" "Кто я: tourist2" "GET" "profiles?select=id,full_name,role" $tourist2Token $null | Out-Null
Invoke-Check "0.3" "Кто я: admin" "GET" "profiles?select=id,full_name,role" $adminToken $null | Out-Null

# --- Без входа ---
Invoke-Check "1" "Без входа: список платежей" "GET" "payments?select=id,amount_cents,status" $null $null | Out-Null
Invoke-Check "2" "Без входа: представление платежей" "GET" "payment_overview?select=amount_cents,status" $null $null | Out-Null

# --- Турист 1: чтение ---
Invoke-Check "3" "Турист 1: только свои платежи" "GET" "payment_overview?select=id,amount_cents,status,guest_name&order=created_at.desc" $tourist1Token $null | Out-Null
$account = Invoke-Check "4" "Турист 1: свой счёт и остаток" "GET" "account_overview?select=account_id,remaining_cents,due_date,room_number" $tourist1Token $null
$accountRows = @($account.Json)
$accountId = $null
if ($accountRows.Count -gt 0) { $accountId = $accountRows[0].account_id }

# --- Турист 1: создание платежа ---
$createdId = $null
if ($accountId) {
  $created = Invoke-Check "5" "Турист 1: создание платежа в пределах остатка" "POST" "payments" $tourist1Token @{
    account_id   = $accountId
    amount_cents = 6000
    comment      = "Проверка RLS: временный платёж"
  }
  $createdRows = @($created.Json)
  if ($createdRows.Count -gt 0) { $createdId = $createdRows[0].id }
}
else {
  Add-Line "### 5. Турист 1: создание платежа"
  Add-Line ""
  Add-Line "Пропущено: не удалось прочитать account_id из account_overview."
  Add-Line ""
}

# --- Турист 1: нарушения правил ---
Invoke-Check "6" "Турист 1: сумма больше остатка" "POST" "payments" $tourist1Token @{
  account_id   = $accountId
  amount_cents = 999999
  comment      = "Больше остатка"
} | Out-Null

Invoke-Check "7" "Турист 1: платёж по чужому счёту (счёт tourist2)" "POST" "payments" $tourist1Token @{
  account_id   = "44444444-4444-4444-8444-555555555555"
  amount_cents = 100
  comment      = "Чужой счёт"
} | Out-Null

Invoke-Check "8" "Турист 1: попытка создать платёж сразу оплаченным" "POST" "payments" $tourist1Token @{
  account_id   = $accountId
  amount_cents = 100
  status       = "paid"
} | Out-Null

if ($tourist1Id) {
  Invoke-Check "9" "Турист 1: повышение своей роли до администратора" "PATCH" "profiles?id=eq.$tourist1Id" $tourist1Token @{
    role = "admin"
  } | Out-Null
}

if ($createdId) {
  Invoke-Check "10" "Турист 1: изменение суммы сверх остатка" "PATCH" "payments?id=eq.$createdId" $tourist1Token @{
    amount_cents = 7000
  } | Out-Null
}

Invoke-Check "11" "Турист 1: изменение оплаченного платежа" "PATCH" "payments?id=eq.55555555-5555-4555-8555-555555555555" $tourist1Token @{
  comment = "Правка оплаченного"
} | Out-Null

Invoke-Check "12" "Турист 1: удаление оплаченного платежа" "DELETE" "payments?id=eq.55555555-5555-4555-8555-555555555555" $tourist1Token $null | Out-Null

# --- Турист 2: изоляция ---
Invoke-Check "13" "Турист 2: список платежей — пустое состояние" "GET" "payment_overview?select=id,amount_cents,status" $tourist2Token $null | Out-Null

if ($createdId) {
  Invoke-Check "14" "Турист 2: чужой платёж по id не виден" "GET" "payments?select=id,amount_cents&id=eq.$createdId" $tourist2Token $null | Out-Null
  Invoke-Check "15" "Турист 2: изменение чужого платежа" "PATCH" "payments?id=eq.$createdId" $tourist2Token @{
    comment = "Чужая правка"
  } | Out-Null
  Invoke-Check "16" "Турист 2: удаление чужого платежа" "DELETE" "payments?id=eq.$createdId" $tourist2Token $null | Out-Null
}

# --- Администратор ---
Invoke-Check "17" "Администратор: платежи своего отеля" "GET" "payment_overview?select=id,amount_cents,status,guest_name&order=created_at.desc" $adminToken $null | Out-Null
Invoke-Check "18" "Администратор: профили гостей отеля" "GET" "profiles?select=id,full_name,role&order=role" $adminToken $null | Out-Null

if ($createdId) {
  Invoke-Check "19" "Администратор: изменение суммы (разрешён только статус)" "PATCH" "payments?id=eq.$createdId" $adminToken @{
    amount_cents = 100
  } | Out-Null
}

Invoke-Check "20" "Администратор: повторная оплата уже оплаченного платежа" "PATCH" "payments?id=eq.55555555-5555-4555-8555-555555555555" $adminToken @{
  status = "paid"
} | Out-Null

if ($accountId) {
  Invoke-Check "21" "Администратор: создание платежа" "POST" "payments" $adminToken @{
    account_id   = $accountId
    amount_cents = 100
    comment      = "Платёж от администратора"
  } | Out-Null
}

# --- Уборка: временный платёж удаляет владелец ---
if ($createdId) {
  Invoke-Check "22" "Турист 1: удаление своего ожидающего платежа" "DELETE" "payments?id=eq.$createdId" $tourist1Token $null | Out-Null
  Invoke-Check "23" "Турист 1: список после уборки" "GET" "payment_overview?select=id,amount_cents,status&order=created_at.desc" $tourist1Token $null | Out-Null
}

$outDir = Split-Path -Parent $OutFile
if ($outDir -and -not (Test-Path $outDir)) {
  New-Item -ItemType Directory -Force -Path $outDir | Out-Null
}
$script:lines | Out-File -FilePath $OutFile -Encoding utf8

Write-Host ""
Write-Host "Готово. Ответы записаны в $OutFile"
