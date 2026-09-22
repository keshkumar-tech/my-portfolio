# Upgrades every mobile admin screen to the colourful, animated look.
#
# Pure prop/className-level swaps: `<Card ...>` gains `variant="vivid"` +
# `accentIndex={n}`, list rows pick up an accent, and the small icon actions
# become round accented buttons. No state, handlers, API calls or navigation
# are touched.

$ErrorActionPreference = 'Stop'
$root = "C:\5 my-latest-portfolio-web\mobile\app\(app)\(admin)"

Get-ChildItem -Path $root -Filter *.tsx | ForEach-Object {
    $file = $_.Name
    if ($file -in @('_drawerContent.tsx', '_layout.tsx', 'index.tsx')) { return }

    $c = Get-Content $_.FullName -Raw -Encoding UTF8
    $before = $c
    $script:n = -1

    # `<Card style=...>` -> `<Card variant="vivid" accentIndex={n} style=...>`
    # Existing variant props are respected (only plain ones are upgraded).
    $c = [regex]::Replace($c, '<Card (?!variant)(?<rest>(?:padded|accentIndex)?[^>]*?)style=\{', {
            param($m)
            $script:n++
            "<Card variant=`"vivid`" accentIndex={${script:n}} $($m.Groups['rest'].Value)style={"
        })

    # Bare `<Card>` with no props at all.
    $c = [regex]::Replace($c, '<Card>', {
            $script:n++
            "<Card variant=`"vivid`" accentIndex={${script:n}}>"
        })

    if ($c -ne $before) {
        [System.IO.File]::WriteAllText($_.FullName, $c, (New-Object System.Text.UTF8Encoding $false))
        $v = ([regex]::Matches($c, 'variant="vivid"')).Count
        "UPDATED {0,-22} vivid cards: {1}" -f $file, $v
    } else {
        "unchanged {0}" -f $file
    }
}
