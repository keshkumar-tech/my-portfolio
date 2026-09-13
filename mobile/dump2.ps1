$adb = "$env:LOCALAPPDATA\Android\Sdk\platform-tools\adb.exe"
& $adb shell uiautomator dump /sdcard/ui3.xml 2>&1 | Out-Null
& $adb shell cat /sdcard/ui3.xml > "c:\5 my-latest-portfolio-web\mobile\ui3.xml"
$c = [System.IO.File]::ReadAllText("c:\5 my-latest-portfolio-web\mobile\ui3.xml")
$m = [regex]::Matches($c, 'content-desc="([^"]+)"[^>]*?bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"')
Write-Output "=== CLICKABLE NODES WITH text/desc ==="
foreach ($x in $m) {
    Write-Output ("{0,-30} -> tap {1} {2}" -f $x.Groups[1].Value, [int](([int]$x.Groups[2].Value + [int]$x.Groups[4].Value) / 2), [int](([int]$x.Groups[3].Value + [int]$x.Groups[5].Value) / 2))
}
Write-Output ""
Write-Output "=== plain text nodes ==="
$m2 = [regex]::Matches($c, 'text="([^"]+)"')
foreach ($x in $m2) { Write-Output $x.Groups[1].Value }
