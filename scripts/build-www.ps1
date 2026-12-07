$root = Split-Path -Parent $PSScriptRoot
$out = Join-Path $root "www"
if (Test-Path $out) { Remove-Item -Recurse -Force $out }
New-Item -ItemType Directory -Path $out | Out-Null

foreach ($f in @("index.html", "style.css", "manifest.json")) {
    $src = Join-Path $root $f
    if (Test-Path $src) { Copy-Item $src -Destination (Join-Path $out $f) }
}

foreach ($d in @("src", "assets")) {
    $srcDir = Join-Path $root $d
    $destDir = Join-Path $out $d
    Copy-Item $srcDir -Destination $destDir -Recurse -Exclude ".gitkeep"
}

Write-Host "Built Capacitor web bundle in $out"
