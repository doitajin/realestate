# Apply Payload field localization: add `localized: true` to text/textarea fields
# Run from repo root:
#   powershell -ExecutionPolicy Bypass -File .\scripts\apply-localization.ps1

$ErrorActionPreference = 'Stop'

$changes = @(
  @{ File = 'src\collections\Users.ts'; Pattern = "(\{ name: 'name', type: 'text', required: true, )admin: \{ width: '50%' \}"; Replacement = '${1}localized: true, admin: { width: "50%" }' }
  @{ File = 'src\collections\Users.ts'; Pattern = "(\{ name: 'phone', type: 'text', )admin: \{ width: '50%' \}"; Replacement = '${1}localized: true, admin: { width: "50%" }' }
  @{ File = 'src\collections\Users.ts'; Pattern = "(\{ name: 'timezone', type: 'text', defaultValue: 'Asia/Muscat', )admin: \{ width: '50%' \}"; Replacement = '${1}localized: true, admin: { width: "50%" }' }
  @{ File = 'src\collections\Users.ts'; Pattern = [regex]::Escape("label: labels['users'].fields.preferredLocations"); Replacement = 'localized: true, label: labels[''users''].fields.preferredLocations' }

  @{ File = 'src\collections\Developers.ts'; Pattern = "(\{ name: 'name', type: 'text', required: true, )admin: \{ width: '50%' \}"; Replacement = '${1}localized: true, admin: { width: "50%" }' }
  @{ File = 'src\collections\Developers.ts'; Pattern = [regex]::Escape("label: labels['developers'].fields.website"); Replacement = 'localized: true, label: labels[''developers''].fields.website' }

  @{ File = 'src\collections\Agents.ts'; Pattern = "(\{ name: 'name', type: 'text', required: true, )admin: \{ width: '50%' \}"; Replacement = '${1}localized: true, admin: { width: "50%" }' }
  @{ File = 'src\collections\Agents.ts'; Pattern = "(\{ name: 'phone', type: 'text', )admin: \{ width: '50%' \}"; Replacement = '${1}localized: true, admin: { width: "50%" }' }

  @{ File = 'src\collections\LeadActivities.ts'; Pattern = "(\{ name: 'summary', type: 'text', required: true, )admin: \{ width: '50%' \}"; Replacement = '${1}localized: true, admin: { width: "50%" }' }
  @{ File = 'src\collections\LeadActivities.ts'; Pattern = [regex]::Escape("label: labels['lead-activities'].fields.notes"); Replacement = 'localized: true, label: labels[''lead-activities''].fields.notes' }
  @{ File = 'src\collections\LeadActivities.ts'; Pattern = [regex]::Escape("label: labels['lead-activities'].fields.nextAction"); Replacement = 'localized: true, label: labels[''lead-activities''].fields.nextAction' }

  @{ File = 'src\collections\Enquiries.ts'; Pattern = [regex]::Escape("label: labels['enquiries'].fields.guestName"); Replacement = 'localized: true, label: labels[''enquiries''].fields.guestName' }
  @{ File = 'src\collections\Enquiries.ts'; Pattern = [regex]::Escape("label: labels['enquiries'].fields.guestPhone"); Replacement = 'localized: true, label: labels[''enquiries''].fields.guestPhone' }
  @{ File = 'src\collections\Enquiries.ts'; Pattern = [regex]::Escape("label: labels['enquiries'].fields.message"); Replacement = 'localized: true, label: labels[''enquiries''].fields.message' }
  @{ File = 'src\collections\Enquiries.ts'; Pattern = [regex]::Escape("label: labels['enquiries'].fields.internalNotes"); Replacement = 'localized: true, label: labels[''enquiries''].fields.internalNotes' }

  @{ File = 'src\collections\ViewingRequests.ts'; Pattern = [regex]::Escape("label: labels['viewing-requests'].fields.customerNotes"); Replacement = 'localized: true, label: labels[''viewing-requests''].fields.customerNotes' }
  @{ File = 'src\collections\ViewingRequests.ts'; Pattern = "(\{ name: 'nextAction', type: 'text', )admin: \{ width: '50%' \}"; Replacement = '${1}localized: true, admin: { width: "50%" }' }
  @{ File = 'src\collections\ViewingRequests.ts'; Pattern = [regex]::Escape("label: labels['viewing-requests'].fields.customerFeedback"); Replacement = 'localized: true, label: labels[''viewing-requests''].fields.customerFeedback' }
  @{ File = 'src\collections\ViewingRequests.ts'; Pattern = [regex]::Escape("label: labels['viewing-requests'].fields.internalNotes"); Replacement = 'localized: true, label: labels[''viewing-requests''].fields.internalNotes' }

  @{ File = 'src\collections\AgentApplications.ts'; Pattern = "(\{ name: 'fullName', type: 'text', required: true, )admin: \{ width: '50%' \}"; Replacement = '${1}localized: true, admin: { width: "50%" }' }
  @{ File = 'src\collections\AgentApplications.ts'; Pattern = "(\{ name: 'phone', type: 'text', )admin: \{ width: '50%' \}"; Replacement = '${1}localized: true, admin: { width: "50%" }' }
  @{ File = 'src\collections\AgentApplications.ts'; Pattern = [regex]::Escape("label: labels['agent-applications'].fields.agency"); Replacement = 'localized: true, label: labels[''agent-applications''].fields.agency' }
  @{ File = 'src\collections\AgentApplications.ts'; Pattern = [regex]::Escape("label: labels['agent-applications'].fields.location"); Replacement = 'localized: true, label: labels[''agent-applications''].fields.location' }
  @{ File = 'src\collections\AgentApplications.ts'; Pattern = [regex]::Escape("label: labels['agent-applications'].fields.bio"); Replacement = 'localized: true, label: labels[''agent-applications''].fields.bio' }
  @{ File = 'src\collections\AgentApplications.ts'; Pattern = [regex]::Escape("label: labels['agent-applications'].fields.reviewNotes"); Replacement = 'localized: true, label: labels[''agent-applications''].fields.reviewNotes' }

  @{ File = 'src\collections\SavedSearches.ts'; Pattern = "(\{ name: 'name', type: 'text', required: true, )admin: \{ width: '50%' \}"; Replacement = '${1}localized: true, admin: { width: "50%" }' }
  @{ File = 'src\collections\SavedSearches.ts'; Pattern = "(\{ name: 'propertyType', type: 'text', )admin: \{ width: '50%' \}"; Replacement = '${1}localized: true, admin: { width: "50%" }' }
  @{ File = 'src\collections\SavedSearches.ts'; Pattern = "(\{ name: 'location', type: 'text', )admin: \{ width: '50%' \}"; Replacement = '${1}localized: true, admin: { width: "50%" }' }

  @{ File = 'src\collections\Notifications.ts'; Pattern = "(\{ name: 'title', type: 'text', required: true, )index: true"; Replacement = '${1}localized: true, index: true' }
  @{ File = 'src\collections\Notifications.ts'; Pattern = [regex]::Escape("label: labels['notifications'].fields.message"); Replacement = 'localized: true, label: labels[''notifications''].fields.message' }

  @{ File = 'src\collections\FeatureFlags.ts'; Pattern = [regex]::Escape("label: labels['feature-flags'].fields.label"); Replacement = 'localized: true, label: labels[''feature-flags''].fields.label' }
  @{ File = 'src\collections\FeatureFlags.ts'; Pattern = [regex]::Escape("label: labels['feature-flags'].fields.description"); Replacement = 'localized: true, label: labels[''feature-flags''].fields.description' }

  @{ File = 'src\collections\FollowUps.ts'; Pattern = "(\{ name: 'title', type: 'text', required: true, )admin: \{ width: '50%' \}"; Replacement = '${1}localized: true, admin: { width: "50%" }' }
  @{ File = 'src\collections\FollowUps.ts'; Pattern = [regex]::Escape("label: labels['follow-ups'].fields.notes"); Replacement = 'localized: true, label: labels[''follow-ups''].fields.notes' }
  @{ File = 'src\collections\FollowUps.ts'; Pattern = "(\{ name: 'nextAction', type: 'text', )admin: \{ width: '50%' \}"; Replacement = '${1}localized: true, admin: { width: "50%" }' }
  @{ File = 'src\collections\FollowUps.ts'; Pattern = [regex]::Escape("label: labels['follow-ups'].fields.dueTime"); Replacement = 'localized: true, label: labels[''follow-ups''].fields.dueTime' }

  @{ File = 'src\collections\AgentAvailability.ts'; Pattern = "(\{ name: 'timezone', type: 'text', defaultValue: 'Asia/Muscat', )admin: \{ width: '50%' \}"; Replacement = '${1}localized: true, admin: { width: "50%" }' }
  @{ File = 'src\collections\AgentAvailability.ts'; Pattern = [regex]::Escape("label: labels['agent-availability'].fields.startTime"); Replacement = 'localized: true, label: labels[''agent-availability''].fields.startTime' }
  @{ File = 'src\collections\AgentAvailability.ts'; Pattern = [regex]::Escape("label: labels['agent-availability'].fields.endTime"); Replacement = 'localized: true, label: labels[''agent-availability''].fields.endTime' }

  @{ File = 'src\collections\Media.ts'; Pattern = [regex]::Escape("label: labels['media'].fields.alt"); Replacement = 'localized: true, label: labels[''media''].fields.alt' }
  @{ File = 'src\collections\Media.ts'; Pattern = [regex]::Escape("label: labels['media'].fields.caption"); Replacement = 'localized: true, label: labels[''media''].fields.caption' }
)

$scriptRoot = Split-Path -Parent $MyInvocation.MyCommand.Path
$projectRoot = Split-Path -Parent $scriptRoot

foreach ($change in $changes) {
  $path = Join-Path $projectRoot $change.File
  if (-not (Test-Path $path)) {
    Write-Warning "Missing: $path"
    continue
  }
  $content = Get-Content -LiteralPath $path -Raw
  $newContent = [regex]::Replace($content, $change.Pattern, $change.Replacement)
  if ($newContent -ne $content) {
    Set-Content -LiteralPath $path -Value $newContent
    Write-Host "Updated: $($change.File)"
  } else {
    Write-Host "No change: $($change.File)"
  }
}

Write-Host "`nDone. Review diffs before running payload build."
