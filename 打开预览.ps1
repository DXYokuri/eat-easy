$ErrorActionPreference = 'Stop'
$project = $PSScriptRoot
$ports = 4176..4190
$previewPort = $null

# Reuse this project's server if it is already responding.
foreach ($port in $ports) {
  try {
    $response = Invoke-WebRequest -Uri "http://127.0.0.1:$port/" -TimeoutSec 1
    if ($response.StatusCode -eq 200 -and $response.Content -match 'EAT EASY|GREEN PLATE') {
      $previewPort = $port
      break
    }
  } catch { }
}

# Otherwise pick the first free port and start the server in the background.
if ($null -eq $previewPort) {
  foreach ($port in $ports) {
    $listener = [System.Net.Sockets.TcpListener]::new([System.Net.IPAddress]::Loopback, $port)
    try {
      $listener.Start()
      $listener.Stop()
      $previewPort = $port
      break
    } catch {
      try { $listener.Stop() } catch { }
    }
  }
}

if ($null -eq $previewPort) { throw 'No free preview port was found between 4176 and 4190.' }

$alreadyRunning = $false
try {
  $response = Invoke-WebRequest -Uri "http://127.0.0.1:$previewPort/" -TimeoutSec 1
  $alreadyRunning = $response.StatusCode -eq 200 -and $response.Content -match 'EAT EASY|GREEN PLATE'
} catch { }

if (-not $alreadyRunning) {
  $node = (Get-Command node -ErrorAction Stop).Source
  $env:PORT = "$previewPort"
  $stdout = Join-Path $env:TEMP 'eat-easy-preview.log'
  $stderr = Join-Path $env:TEMP 'eat-easy-preview-error.log'
  Start-Process -FilePath $node -ArgumentList 'server.mjs' -WorkingDirectory $project -WindowStyle Hidden -RedirectStandardOutput $stdout -RedirectStandardError $stderr | Out-Null

  $ready = $false
  for ($attempt = 0; $attempt -lt 30; $attempt++) {
    Start-Sleep -Milliseconds 300
    try {
      $response = Invoke-WebRequest -Uri "http://127.0.0.1:$previewPort/" -TimeoutSec 1
      if ($response.StatusCode -eq 200 -and $response.Content -match 'EAT EASY|GREEN PLATE') {
        $ready = $true
        break
      }
    } catch { }
  }
  if (-not $ready) { throw "Preview did not respond on port $previewPort. Check $stderr" }
}

$url = "http://localhost:$previewPort/"
Start-Process $url
Write-Host "Eat Easy preview opened: $url"
Write-Host 'You can close this window; the preview server will keep running.'
Read-Host 'Press Enter to close this window'
