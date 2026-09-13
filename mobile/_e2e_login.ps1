# End-to-end login probe for com.kesh.portfolio
$adb = "$env:LOCALAPPDATA\Android\Sdk\platform-tools\adb.exe"
$out = "c:\5 my-latest-portfolio-web\mobile\_e2e"

function Dump([string]$tag) {
  & $adb shell uiautomator dump /sdcard/_e2e.xml 2>&1 | Out-Null
  $raw = & $adb shell cat /sdcard/_e2e.xml
  [System.IO.File]::WriteAllText("$out-$tag.xml", ($raw -join "`n"), [System.Text.Encoding]::UTF8)
  $c = ($raw -join "`n")
  Write-Output "===== [$tag] ====="
  $m = [regex]::Matches($c, '<node[^>]*?>')
  foreach ($x in $m) {
    $n = $x.Value
    $t = [regex]::Match($n, 'text="([^"]*)"').Groups[1].Value
    $d = [regex]::Match($n, 'content-desc="([^"]*)"').Groups[1].Value
    $cl = $n -match 'clickable="true"'
    $b = [regex]::Match($n, 'bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"')
    if (($t -or $d) -and $b.Success) {
      $cx = [int](([int]$b.Groups[1].Value + [int]$b.Groups[3].Value) / 2)
      $cy = [int](([int]$b.Groups[2].Value + [int]$b.Groups[4].Value) / 2)
      Write-Output ("  text='{0}' desc='{1}' clickable={2} center={3},{4}" -f $t, $d, $cl, $cx, $cy)
    }
  }
  Write-Output ""
}

function TapCenter([string]$label) {
  & $adb shell uiautomator dump /sdcard/_e2e.xml 2>&1 | Out-Null
  $c = (& $adb shell cat /sdcard/_e2e.xml) -join "`n"
  $m = [regex]::Matches($c, '<node[^>]*?>')
  foreach ($x in $m) {
    $n = $x.Value
    $t = [regex]::Match($n, 'text="([^"]*)"').Groups[1].Value
    $b = [regex]::Match($n, 'bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"')
    if ($t -eq $label -and $b.Success) {
      $cx = [int](([int]$b.Groups[1].Value + [int]$b.Groups[3].Value) / 2)
      $cy = [int](([int]$b.Groups[2].Value + [int]$b.Groups[4].Value) / 2)
      Write-Output "TAP '$label' at $cx,$cy"
      & $adb shell input tap $cx $cy
      return $true
    }
  }
  Write-Output "NOT FOUND: '$label'"
  return $false
}

Dump "01-launch"

Write-Output "--- logcat errors ---"
& $adb logcat -d -t 300 | Select-String -Pattern 'ReactNativeJS|AndroidRuntime|FATAL' | Select-Object -First 30
# Scroll the home screen to the bottom to find the Login button
& $adb shell input swipe 540 1800 540 400 400
Start-Sleep -Seconds 2
Dump "02-home-scrolled"
