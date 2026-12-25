$ErrorActionPreference = 'Stop'
# Copy the plugin half into the desktop profile.
# Paths are derived from $PSScriptRoot so this file stays ASCII-only.
$src = Split-Path -Parent $PSScriptRoot
$dst = Join-Path $env:USERPROFILE '.dsh\profiles\desktop\node_modules\@openviking\dsh-openviking-settings'
if (-not (Test-Path $dst)) { New-Item -ItemType Directory -Path $dst -Force | Out-Null }
foreach ($name in @('index.js', 'client.js')) {
  $from = Join-Path $src $name
  if (-not (Test-Path $from)) { throw "missing source: $name" }
  Copy-Item -Path $from -Destination (Join-Path $dst $name) -Force
  "copied $name -> $dst ($((Get-Item (Join-Path $dst $name)).Length) bytes)"
}
