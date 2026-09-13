$base = "c:\5 my-latest-portfolio-web\mobile"
$files = Get-ChildItem "$base\app", "$base\src" -Recurse -Include *.tsx, *.ts

Write-Output "=== FILES CONTAINING MOJIBAKE (0xC3 0xA2 = 'a-hat' prefix) ==="
foreach ($f in $files) {
    $bytes = [System.IO.File]::ReadAllBytes($f.FullName)
    $bad = 0
    for ($i = 0; $i -lt $bytes.Length - 2; $i++) {
        # CP1252-interpreted UTF-8 for '→' becomes C3 A2 C2 86 C2 92
        if ($bytes[$i] -eq 0xC3 -and $bytes[$i + 1] -eq 0xA2 -and $bytes[$i + 2] -eq 0xC2) { $bad++ }
    }
    if ($bad -gt 0) { Write-Output "$($f.FullName.Replace($base, ''))  -> $bad occurrence(s)" }
}

Write-Output ""
Write-Output "=== FILES WITH PROPER U+2192 ==="
foreach ($f in $files) {
    $txt = [System.IO.File]::ReadAllText($f.FullName)
    if ($txt.Contains([char]0x2192)) { Write-Output $f.FullName.Replace($base, '') }
}
