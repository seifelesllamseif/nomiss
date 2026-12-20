$ErrorActionPreference = "Stop"
$ProgressPreference = "SilentlyContinue"
[Net.ServicePointManager]::SecurityProtocol = [Net.ServicePointManager]::SecurityProtocol -bor [Net.SecurityProtocolType]::Tls12

$repo = "seifelesllamseif/nomiss"
$dir = if ($env:NOMISS_INSTALL_DIR) { $env:NOMISS_INSTALL_DIR } else { Join-Path $env:LOCALAPPDATA "nomiss\bin" }
$archive = "nomiss-x86_64-pc-windows-msvc.tar.gz"
$url = "https://github.com/$repo/releases/latest/download"
$tmp = New-Item -ItemType Directory -Path (Join-Path ([IO.Path]::GetTempPath()) ([Guid]::NewGuid()))

try {
  Invoke-WebRequest -UseBasicParsing "$url/$archive" -OutFile "$tmp\$archive"
  Invoke-WebRequest -UseBasicParsing "$url/checksums.txt" -OutFile "$tmp\checksums.txt"
  $expected = ((Get-Content "$tmp\checksums.txt") | Where-Object { $_ -like "* $archive" }).Split(" ")[0]
  $actual = (Get-FileHash "$tmp\$archive" -Algorithm SHA256).Hash.ToLower()
  if ($expected -ne $actual) { throw "nomiss: checksum mismatch for $archive" }

  tar -xzf "$tmp\$archive" -C $tmp
  New-Item -ItemType Directory -Force -Path $dir | Out-Null
  Move-Item -Force "$tmp\nomiss.exe" "$dir\nomiss.exe"
  Write-Output "installed $(& "$dir\nomiss.exe" --version) to $dir\nomiss.exe"

  $path = [Environment]::GetEnvironmentVariable("Path", "User")
  if (-not (($path -split ";") -contains $dir)) {
    [Environment]::SetEnvironmentVariable("Path", "$path;$dir", "User")
    Write-Output "added $dir to your PATH; open a new terminal to use it"
  }
} finally {
  Remove-Item -Recurse -Force $tmp
}
