param(
    [string]$BaseUrl = 'http://10.73.82.116:8085',
    [Parameter(Mandatory = $true)][ValidatePattern('^[0-9]{5}$')][string]$SiteId
)
$ErrorActionPreference = 'Stop'
$headers = @{ 'X-Site-Id' = $SiteId; 'X-Client-App' = 'ric-mobile-smoke-test' }
$routes = @('/health', '/health/ready', '/api/v1/store', '/api/v1/network', '/api/v1/devices', '/api/v1/incidents', '/api/v1/appointments', '/api/v1/alerts', '/api/v1/actions', '/api/v1/notifications/unread-count')
$failed = 0
foreach ($route in $routes) {
    try {
        $null = Invoke-RestMethod -Uri ($BaseUrl.TrimEnd('/') + $route) -Headers $headers -TimeoutSec 20
        Write-Host "PASS $route" -ForegroundColor Green
    } catch {
        $failed++
        Write-Host "FAIL $route : $($_.Exception.Message)" -ForegroundColor Red
    }
}
# Notifications listing records delivery; mutation endpoints are deliberately not
# invoked by this connectivity check. Exercise them in the app on POC records.
if ($failed -gt 0) { exit 1 }
Write-Host 'All connectivity checks passed.' -ForegroundColor Green
