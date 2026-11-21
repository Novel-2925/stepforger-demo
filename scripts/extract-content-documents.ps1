param(
  [Parameter(Mandatory = $true)][string]$StoryDocument,
  [Parameter(Mandatory = $true)][string]$QuestionDocument
)
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.IO.Compression.FileSystem
$projectRoot = Split-Path -Parent $PSScriptRoot
$outputDirectory = Join-Path $projectRoot 'docs/content-source'
$documents = @(@($StoryDocument, 'story'), @($QuestionDocument, 'questions'))
foreach ($document in $documents) {
  if (!(Test-Path -LiteralPath $document[0] -PathType Leaf)) { throw "Document not found: $($document[0])" }
}
New-Item -ItemType Directory -Path $outputDirectory -Force | Out-Null
$provenance = @()
foreach ($document in $documents) {
  $archive = [IO.Compression.ZipFile]::OpenRead((Resolve-Path -LiteralPath $document[0]).Path)
  try {
    $entry = $archive.GetEntry('word/document.xml')
    if (!$entry) { throw "No Word document body in $($document[0])" }
    $reader = [IO.StreamReader]::new($entry.Open())
    try { [xml]$xml = $reader.ReadToEnd() } finally { $reader.Dispose() }
    $namespace = [Xml.XmlNamespaceManager]::new($xml.NameTable)
    $namespace.AddNamespace('w', 'http://schemas.openxmlformats.org/wordprocessingml/2006/main')
    # Document paragraphs are content only, including any instructional passages.
    $paragraphs = @($xml.SelectNodes('//w:p', $namespace) | ForEach-Object {
      ($_.SelectNodes('.//w:t', $namespace) | ForEach-Object { $_.'#text' }) -join ''
    })
    [IO.File]::WriteAllLines((Join-Path $outputDirectory "$($document[1]).txt"), $paragraphs, [Text.UTF8Encoding]::new($false))
    $provenance += @{file = [IO.Path]::GetFileName($document[0]); sha256 = (Get-FileHash -LiteralPath $document[0] -Algorithm SHA256).Hash.ToLower()}
    Write-Output "$($document[1]): extracted $($paragraphs.Count) paragraphs"
  } finally { $archive.Dispose() }
}
[IO.File]::WriteAllText((Join-Path $outputDirectory 'provenance.json'), ($provenance | ConvertTo-Json), [Text.UTF8Encoding]::new($false))
Write-Output 'Review the extracted sources, then run npm run content:import.'
