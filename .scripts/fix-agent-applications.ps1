$ErrorActionPreference = 'Stop'

$path = 'src\collections\AgentApplications.ts'
$content = Get-Content -LiteralPath $path -Raw

$content = [regex]::Replace($content, [regex]::Escape("label: labels['agent-applications'].fields.agency"), 'localized: true, label: labels[''agent-applications''].fields.agency')
$content = [regex]::Replace($content, [regex]::Escape("label: labels['agent-applications'].fields.location"), 'localized: true, label: labels[''agent-applications''].fields.location')
$content = [regex]::Replace($content, [regex]::Escape("label: labels['agent-applications'].fields.bio"), 'localized: true, label: labels[''agent-applications''].fields.bio')
$content = [regex]::Replace($content, [regex]::Escape("label: labels['agent-applications'].fields.reviewNotes"), 'localized: true, label: labels[''agent-applications''].fields.reviewNotes')

Set-Content -LiteralPath $path -Value $content
Write-Host 'Updated: src\collections\AgentApplications.ts'
