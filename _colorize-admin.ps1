# Applies the colourful admin classes to every admin page in one pass.
#
# Each rule is a pure className swap — no JSX structure, props, handlers or
# logic are touched, so behaviour is identical and only the styling changes.
# A single rotating accent counter is shared across all replacements in a file
# so adjacent panels/rows/cards each get a different hue.

$ErrorActionPreference = 'Stop'
$ACC = @('accent-a', 'accent-b', 'accent-c', 'accent-d', 'accent-e', 'accent-f')

Get-ChildItem -Path . -Filter *.jsx | ForEach-Object {
    $file = $_.Name
    if ($file -eq 'Dashboard.jsx') { return }   # already handled

    $c = Get-Content $_.FullName -Raw -Encoding UTF8
    $before = $c
    $script:n = -1
    $next = { $script:n++; $ACC[$script:n % 6] }

    # 1) Panels: glass rounded-* -> panel-vivid + rotating accent
    $c = [regex]::Replace($c, 'className="glass (rounded-[a-z0-9]+)', {
            param($m) "className=`"panel-vivid $(& $next) glass $($m.Groups[1].Value)"
        })

    # 2) Primary gradient buttons -> sweeping-shine CTA
    $c = $c.Replace('rounded-full px-4 py-2 bg-gradient-to-r from-primary to-secondary text-white text-sm font-bold',
                    'btn-primary-vivid accent-a rounded-full px-4 py-2 text-white text-sm font-bold')
    $c = $c.Replace('w-full rounded-full py-3 bg-gradient-to-r from-primary to-secondary text-white font-bold',
                    'btn-primary-vivid accent-a w-full rounded-full py-3 text-white font-bold')
    $c = $c.Replace('rounded-full py-3 bg-gradient-to-r from-primary to-secondary text-white font-bold',
                    'btn-primary-vivid accent-a rounded-full py-3 text-white font-bold')

    # 3) Modals: the dark scrim + the glass dialog
    $c = $c.Replace('fixed inset-0 bg-black/70 backdrop-blur-sm',
                    'scrim-in fixed inset-0 bg-black/70 backdrop-blur-sm')
    $c = $c.Replace('fixed inset-0 bg-black/80 backdrop-blur-sm',
                    'scrim-in fixed inset-0 bg-black/80 backdrop-blur-sm')
    $c = [regex]::Replace($c, 'className="(panel-vivid [a-z0-9-]+ )?glass rounded-2xl (p-8|p-6)( max-w-[a-z0-9]+ w-full)? relative', {
            param($m)
            $acc = if ($m.Groups[1].Value) { $m.Groups[1].Value.Trim() } else { 'accent-a' }
            "className=`"modal-vivid $acc glass rounded-2xl $($m.Groups[2].Value)$($m.Groups[3].Value) relative"
        })

    # 4) Form inputs: accent focus ring
    $c = $c.Replace('bg-white/5 border-white/10 rounded-lg', 'input-vivid bg-white/5 border-white/10 rounded-lg')
    $c = $c.Replace('rounded-lg border-white/10 focus:border-accent', 'input-vivid rounded-lg border-white/10')
    $c = $c.Replace('rounded-lg border-white/10 focus:border-accent', 'input-vivid rounded-lg border-white/10')

    # 5) Table / list rows: accent rail + zebra hover
    $c = $c.Replace('hover:bg-white/5 transition-colors', 'row-vivid')
    $c = $c.Replace('hover:bg-white/10 transition-colors', 'row-vivid')

    # 6) Small icon actions: circular hover with accent fill
    $c = $c.Replace('className="hover:text-accent"', 'className="icon-action"')
    $c = $c.Replace('className="text-light/50 hover:text-accent"', 'className="icon-action text-light/50"')
    $c = $c.Replace('className="text-light/50 hover:text-red-400"', 'className="icon-action icon-action-danger text-light/50"')
    $c = $c.Replace('className="hover:text-red-400 ml-auto"', 'className="icon-action icon-action-danger ml-auto"')

    if ($c -ne $before) {
        [System.IO.File]::WriteAllText($_.FullName, $c, (New-Object System.Text.UTF8Encoding $false))
        $pv = ([regex]::Matches($c, 'panel-vivid')).Count
        $mv = ([regex]::Matches($c, 'modal-vivid')).Count
        $iv = ([regex]::Matches($c, 'input-vivid')).Count
        $rv = ([regex]::Matches($c, 'row-vivid')).Count
        $bt = ([regex]::Matches($c, 'btn-primary-vivid')).Count
        $ia = ([regex]::Matches($c, 'icon-action')).Count
        "UPDATED {0,-24} panel:{1} modal:{2} input:{3} row:{4} btn:{5} icon:{6}" -f $file, $pv, $mv, $iv, $rv, $bt, $ia
    } else {
        "unchanged {0}" -f $file
    }
}
