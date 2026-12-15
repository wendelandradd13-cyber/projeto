# Carregue com: . ./scripts/environment.ps1
$nodeDirectory='C:\Program Files\Microsoft Visual Studio\18\Community\MSBuild\Microsoft\VisualStudio\NodeJs'
if(-not (Get-Command node -ErrorAction SilentlyContinue) -and (Test-Path -LiteralPath "$nodeDirectory\node.exe")) {
 $env:Path=$nodeDirectory+';'+$env:Path
}
if(-not (Get-Command dotnet -ErrorAction SilentlyContinue) -and (Test-Path -LiteralPath 'C:\Program Files\dotnet\dotnet.exe')) {
 $env:Path='C:\Program Files\dotnet;'+$env:Path
}
node -v
npm.cmd -v
dotnet --version
