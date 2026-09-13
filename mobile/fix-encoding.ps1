$base = "c:\5 my-latest-portfolio-web\mobile"

# These two files were re-encoded by an earlier PowerShell write and now hold
# the CP1252-misread bytes of the intended UTF-8 characters.
# Map: mojibake -> intended character
$files = @(
    "$base\app\(app)\(tabs)\index.tsx",
    "$base\app\(app)\(tabs)\_layout.tsx"
)

# Build the replacement table.
# 'â†''  is the 3-char CP1252 reading of '→' (E2 86 92)
# A single 'â' followed by various bytes covers em-dash / quotes / euro.
$map = @(
    @{ bad = [string]([char]0x00E2 + [char]0x2020 + [char]0x2019); good = [string][char]0x2192 },  # -> right arrow
    @{ bad = [string]([char]0x00E2 + [char]0x2020);        good = [string][char]0x2192 },
    @{ bad = [string]([char]0x00E2 + [char]0x20AC + [char]0x2122); good = [string][char]0x2019 },  # -> right single quote
    @{ bad = [string]([char]0x00E2 + [char]0x20AC + [char]0x009C); good = [string][char]0x201C },  # -> left double quote
    @{ bad = [string]([char]0x00E2 + [char]0x20AC + [char]0x009D); good = [string][char]0x201D },  # -> right double quote
    @{ bad = [string]([char]0x00E2 + [char]0x20AC + [char]0x201D); good = [string][char]0x201D },
    @{ bad = [string]([char]0x00E2 + [char]0x20AC + [char]0x0093); good = [string][char]0x2013 },  # -> en dash
    @{ bad = [string]([char]0x00E2 + [char]0x20AC + [char]0x0094); good = [string][char]0x2014 },  # -> em dash
    @{ bad = [string]([char]0x00E2 + [char]0x20AC + [char]0x00A6); good = [string][char]0x2026 },  # -> ellipsis
    @{ bad = [string]([char]0x00C3 + [char]0x00A9); good = [string][char]0x00E9 }
)

foreach ($path in $files) {
    if (-not (Test-Path $path)) { Write-Output "MISSING: $path"; continue }
    $txt = [System.IO.File]::ReadAllText($path, [System.Text.Encoding]::UTF8)
    $orig = $txt
    $applied = 0
    foreach ($m in $map) {
        if ($txt.Contains($m.bad)) {
            $n = ([regex]::Matches($txt, [regex]::Escape($m.bad))).Count
            $txt = $txt.Replace($m.bad, $m.good)
            $applied += $n
            Write-Output ("  replaced {0}x  U+{1:X4}... -> U+{2:X4}" -f $n, [int][char]$m.bad[0], [int][char]$m.good[0])
        }
    }
    if ($txt -ne $orig) {
        # Write WITHOUT a BOM, as strict UTF-8 (Metro reads these as UTF-8).
        $enc = New-Object System.Text.UTF8Encoding($false)
        [System.IO.File]::WriteAllText($path, $txt, $enc)
        Write-Output "FIXED ($applied chars): $($path.Replace($base, ''))"
    }
    else {
        Write-Output "no change: $($path.Replace($base, ''))"
    }
}

Write-Output ""
Write-Output "=== remaining suspicious chars ==="
foreach ($path in $files) {
    $txt = [System.IO.File]::ReadAllText($path, [System.Text.Encoding]::UTF8)
    $bad = @{}
    foreach ($ch in $txt.ToCharArray()) {
        $code = [int][char]$ch
        if ($code -in 0x00E2, 0x2020, 0x20AC) { $bad["U+{0:X4}" -f $code] = $true }
    }
    if ($bad.Count) { Write-Output "$($path.Replace($base,'')) still has: $($bad.Keys -join ', ')" }
    else { Write-Output "$($path.Replace($base,'')) is CLEAN" }
}
