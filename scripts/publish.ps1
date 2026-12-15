$ErrorActionPreference='Stop'
$projectRoot=Split-Path $PSScriptRoot -Parent
Push-Location $projectRoot
try {
 Push-Location frontend
 npm.cmd ci
 if($LASTEXITCODE -ne 0){throw 'Falha ao instalar o frontend.'}
 npm.cmd run build
 if($LASTEXITCODE -ne 0){throw 'Falha ao compilar o frontend.'}
 Pop-Location
 dotnet publish backend/ScoobyShop.Api -c Release -o dist/production
 if($LASTEXITCODE -ne 0){throw 'Falha ao publicar a API.'}
 New-Item -ItemType Directory -Force -Path dist/production/wwwroot | Out-Null
 Copy-Item -Path dist/meu-primeiro-app/browser/* -Destination dist/production/wwwroot -Recurse -Force
 Write-Host 'Pacote criado em dist/production. Configure as variáveis antes de iniciar a API.'
} finally { Pop-Location }
