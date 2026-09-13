$base = "c:\5 my-latest-portfolio-web\mobile"
$files = Get-ChildItem "$base\app", "$base\src" -Recurse -Include *.tsx, *.ts

Write-Output "=== FILES WITH UTF-8 BOM (0xEF 0xBB 0xBF) ==="
$bomCount = 0
foreach ($f in $files) {
    $b = [System.IO.File]::ReadAllBytes($f.FullName)
    if ($b.Length -ge 3 -and $b[0] -eq 0xEF -and $b[1] -eq 0xBB -and $b[2] -eq 0xBF) {
        Write-Output "BOM -> $($f.FullName.Replace($base, ''))"
        $bomCount++
    }
}
if ($bomCount -eq 0) { Write-Output "(none)" }

Write-Output ""
Write-Output "=== NON-ASCII CHARACTERS PER FILE (these are what can corrupt) ==="
foreach ($f in $files) {
    $txt = [System.IO.File]::ReadAllText($f.FullName)
    $found = @{}
    foreach ($ch in $txt.ToCharArray()) {
        $code = [int][char]$ch
        if ($code -gt 127) {
            $key = "{0} U+{1:X4}" -f $ch, $code
            if ($found.ContainsKey($key)) { $found[$key]++ } else { $found[$key] = 1 }
        }
    }
    if ($found.Count -gt 0) {
        $desc = ($found.GetEnumerator() | Sort-Object Name | ForEach-Object { "$($_.Key) x$($_.Value)" }) -join ', '
        Write-Output "$($f.FullName.Replace($base, '')) -> $desc"
    }
}
