[CmdletBinding()]
param(
    [Parameter(Mandatory = $true)]
    [string]$BackendJar,
    [Parameter(Mandatory = $true)]
    [string]$FrontendDist,
    [switch]$Replace
)

$ErrorActionPreference = "Stop"
$Jar = Get-Item -LiteralPath $BackendJar
$Dist = Get-Item -LiteralPath $FrontendDist
if ($Jar.PSIsContainer -or $Jar.Extension -ne ".jar" -or $Jar.Length -le 0) {
    throw "BackendJar must be the non-empty executable Spring Boot JAR."
}
if (-not $Dist.PSIsContainer -or -not (Test-Path -LiteralPath (Join-Path $Dist.FullName "index.html") -PathType Leaf)) {
    throw "FrontendDist must be the built Vite dist directory."
}

$Target = Join-Path $PSScriptRoot "artifacts"
if ((Test-Path -LiteralPath $Target) -and -not $Replace) {
    throw "Artifacts already exist. To stage a new release, rerun with -Replace (keeps a backup)."
}

$Stamp = (Get-Date -Format "yyyyMMdd-HHmmss") + "-" + ([guid]::NewGuid().ToString("N").Substring(0,8))
$Next = Join-Path $PSScriptRoot "artifacts.next-$Stamp"
New-Item -ItemType Directory -Path $Next | Out-Null
try {
    Copy-Item -LiteralPath $Jar.FullName -Destination (Join-Path $Next "app.jar")
    Copy-Item -LiteralPath $Dist.FullName -Destination (Join-Path $Next "dist") -Recurse
    if ((Test-Path -LiteralPath $Target)) {
        Rename-Item -LiteralPath $Target -NewName "artifacts.previous-$Stamp"
    }
    Rename-Item -LiteralPath $Next -NewName "artifacts"
} catch {
    Write-Warning "Staging failed. Existing release may be in artifacts.previous-$Stamp; inspect before retrying."
    throw
}
Write-Host "Release artifacts staged successfully."
Get-FileHash -LiteralPath (Join-Path $Target "app.jar") -Algorithm SHA256
