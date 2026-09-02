$ErrorActionPreference = 'Stop'

$path = 'src\collections\AgentAvailability.ts'
$content = Get-Content -LiteralPath $path -Raw

$content = [regex]::Replace($content, [regex]::Escape("label: labels['agent-availability'].fields.startTime"), 'localized: true, label: labels[''agent-availability''].fields.startTime')
$content = [regex]::Replace($content, [regex]::Escape("label: labels['agent-availability'].fields.endTime"), 'localized: true, label: labels[''agent-availability''].fields.endTime')

Set-Content -LiteralPath $path -Value $content
Write-Host 'Updated: src\collections\AgentAvailability.ts'

$path2 = 'src\collections\Media.ts'
$content2 = Get-Content -LiteralPath $path2 -Raw

$content2 = [regex]::Replace($content2, [regex]::Escape("label: labels['media'].fields.alt"), 'localized: true, label: labels[''media''].fields.alt')
$content2 = [regex]::Replace($content2, [regex]::Escape("label: labels['media'].fields.caption"), 'localized: true, label: labels[''media''].fields.caption')

Set-Content -LiteralPath $path2 -Value $content2
Write-Host 'Updated: src\collections\Media.ts'
