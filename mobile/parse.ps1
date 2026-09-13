param([string]$File)
$c = [System.IO.File]::ReadAllText($File)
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
    $pw = $n -match 'password="true"'
    Write-Output ("text='{0}' desc='{1}' click={2} pw={3} @{4},{5}" -f $t, $d, $cl, $pw, $cx, $cy)
  }
}
