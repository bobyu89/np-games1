# Verify a release in a fresh profile, under a path with spaces and CJK text.
param([switch]$GamesOnly)
$ErrorActionPreference = 'Stop'
$app = (Resolve-Path -LiteralPath (Join-Path $PSScriptRoot '../..')).Path
$handoff = (Resolve-Path -LiteralPath (Join-Path $app '../handoff')).Path
$place = Join-Path ([IO.Path]::GetTempPath()) 'ithaca-clips/island'
$target = Join-Path $place ('08 解壓試玩 ' + [Guid]::NewGuid().ToString('N').Substring(0,8))
if (Test-Path -LiteralPath $target) { throw 'Please use a new location.' }
New-Item -ItemType Directory -Path $target | Out-Null

function Test-SailingFiles([string]$Folder, [string]$ListFile) {
    $base = [IO.Path]::GetFullPath($Folder) + [IO.Path]::DirectorySeparatorChar
    $lines = Get-Content -LiteralPath (Join-Path $base $ListFile) -Encoding UTF8
    foreach ($line in $lines) {
        if ($line -notmatch '^([a-f0-9]{64})  (.+)$') { throw 'Unexpected digest format.' }
        $expected = $Matches[1]
        $item = [IO.Path]::GetFullPath((Join-Path $base $Matches[2]))
        if (-not $item.StartsWith($base, [StringComparison]::OrdinalIgnoreCase)) { throw 'Check path.' }
        if ((Get-FileHash -LiteralPath $item -Algorithm SHA256).Hash -ne $expected) {
            throw "Changed file $item"
        }
    }
    Write-Output "$Folder verified $($lines.Count) files"
}

$priorGameFolder = $env:PORTABLE_GAME
Push-Location -LiteralPath $app
try {
    if (-not $GamesOnly) { Test-SailingFiles $handoff '歸航記-08-SHA256.txt' }
    $sets = @('手機試玩包')
    if (-not $GamesOnly) { $sets += '試玩與觀映' }
    foreach ($entry in $sets) {
        $file = Join-Path $handoff ("歸航記-08-" + $entry + '.zip')
        $folder = Join-Path $target $entry
        [IO.Compression.ZipFile]::ExtractToDirectory($file, $folder)
        Test-SailingFiles $folder 'SHA256.txt'
        $env:PORTABLE_GAME = $folder
        if ($entry -eq '手機試玩包') {
            node tools/wind/phone-check.mjs
        } else {
            node tools/wind/salon-check.mjs
        }
        if ($LASTEXITCODE -ne 0) { throw "Reopened preview failed in $entry" }
    }
} finally {
    $env:PORTABLE_GAME = $priorGameFolder
    Pop-Location
}
