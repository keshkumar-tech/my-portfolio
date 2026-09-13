$adb = "$env:LOCALAPPDATA\Android\Sdk\platform-tools\adb.exe"
& $adb shell uiautomator dump /sdcard/ui4.xml 2>&1 | Out-Null
& $adb shell cat /sdcard/ui4.xml > "c:\5 my-latest-portfolio-web\mobile\ui4.xml"
$c = [System.IO.File]::ReadAllText("c:\5 my-latest-portfolio-web\mobile\ui4.xml")

# Every node with a text/desc, showing raw bounds + clickable flag
$m = [regex]::Matches($c, '<node[^>]*?bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"[^>]*?>')
Write-Output "=== ALL BOUNDED NODES ==="
foreach ($x in $m) {
    $node = $x.Value
    $t = ''
    $tm = [regex]::Match($node, 'text="([^"]*)"')
    if ($tm.Success) { $t = $tm.Groups[1].Value }
    $dm = [regex]::Match($node, 'content-desc="([^"]*)"')
    $d = if ($dm.Success) { $dm.Groups[1].Value } else { '' }
    $clickable = $node -match 'clickable="true"'
    if ($t -or $d) {
        $cx = [int](([int]$x.Groups[1].Value + [int]$x.Groups[3].Value) / 2)
        $cy = [int](([int]$x.Groups[2].Value + [int]$x.Groups[4].Value) / 2)
        Write-Output ("text='{0}' desc='{1}' clickable={2} bounds=[{3},{4}][{5},{6}] center={7},{8}" -f $t, $d, $clickable, $x.Groups[1].Value, $x.Groups[2].Value, $x.Groups[3].Value, $x.Groups[4].Value, $cx, $cy)
    }
}
