# Apply Payload field localization: add `localized: true` to text/textarea fields
# Run from repo root:
#   powershell -ExecutionPolicy Bypass -File .\scripts\apply-localization.ps1

$ErrorActionPreference = 'Stop'

$changes = @(
  @{ File = 'src\collections\Users.ts'; Pattern = "(\{ name: 'name', type: 'text', required: true, )admin: \{ width: '50%' \}"; Replacement = '${1}localized: true, admin: { width: "50%" }' }
  @{ File = 'src\collections\Users.ts'; Pattern = "(\{ name: 'phone', type: 'text', )admin: \{ width: '50%' \}"; Replacement = '${1}localized: true, admin: { width: "50%" }' }
  @{ File = 'src\collections\Users.ts'; Pattern = "(\{ name: 'timezone', type: 'text', defaultValue: 'Asia/Muscat', )admin: \{ width: '50%' \}"; Replacement = '${1}localized: true, admin: { width: "50%" }' }
  @{ File = 'src\collections\Users.ts'; Pattern = "(\{ name: 'preferredLocations', type: 'text', )label: labels\['users'\]\.fields\.preferredLocations"; Replacement = '${1}localized: true, label: labels['"'"'users'"'"'].fields.preferredLocations' }

  @{ File = 'src\collections\Developers.ts'; Pattern = "(\{ name: 'name', type: 'text', required: true, )admin: \{ width: '50%' \}"; Replacement = '${1}localized: true, admin: { width: "50%" }' }
  @{ File = 'src\collections\Developers.ts'; Pattern = "(\{ name: 'website', type: 'text', )admin: \{ width: '50%' \}"; Replacement = '${1}localized: true, admin: { width: "50%" }' }

  @{ File = 'src\collections\Agents.ts'; Pattern = "(\{ name: 'name', type: 'text', required: true, )admin: \{ width: '50%' \}"; Replacement = '${1}localized: true, admin: { width: "50%" }' }
  @{ File = 'src\collections\Agents.ts'; Pattern = "(\{ name: 'phone', type: 'text', )admin: \{ width: '50%' \}"; Replacement = '${1}localized: true, admin: { width: "50%" }' }

  @{ File = 'src\collections\LeadActivities.ts'; Pattern = "(\{ name: 'summary', type: 'text', required: true, )admin: \{ width: '50%' \}"; Replacement = '${1}localized: true, admin: { width: "50%" }' }
  @{ File = 'src\collections\LeadActivities.ts'; Pattern = "(\{ name: 'notes', type: 'textarea', )label: labels\['lead-activities'\]\.fields\.notes"; Replacement = '${1}localized: true, label: labels['"'"'lead-activities'"'"'].fields.notes' }
  @{ File = 'src\collections\LeadActivities.ts'; Pattern = "(\{ name: 'nextAction', type: 'text', )label: labels\['lead-activities'\]\.fields\.nextAction"; Replacement = '${1}localized: true, label: labels['"'"'lead-activities'"'"'].fields.nextAction' }

  @{ File = 'src\collections\Enquiries.ts'; Pattern = "(\{ name: 'guestName', type: 'text', )label: labels\['enquiries'\]\.fields\.guestName"; Replacement = '${1}localized: true, label: labels['"'"'enquiries'"'"'].fields.guestName' }
  @{ File = 'src\collections\Enquiries.ts'; Pattern = "(\{ name: 'guestPhone', type: 'text', )label: labels\['enquiries'\]\.fields\.guestPhone"; Replacement = '${1}localized: true, label: labels['"'"'enquiries'"'"'].fields.guestPhone' }
  @{ File = 'src\collections\Enquiries.ts'; Pattern = "(\{ name: 'message', type: 'textarea', required: true, )label: labels\['enquiries'\]\.fields\.message"; Replacement = '${1}localized: true, label: labels['"'"'enquiries'"'"'].fields.message' }
  @{ File = 'src\collections\Enquiries.ts'; Pattern = "(\{ name: 'internalNotes', type: 'textarea', )label: labels\['enquiries'\]\.fields\.internalNotes"; Replacement = '${1}localized: true, label: labels['"'"'enquiries'"'"'].fields.internalNotes' }

  @{ File = 'src\collections\ViewingRequests.ts'; Pattern = "(\{ name: 'customerNotes', type: 'textarea', )label: labels\['viewing-requests'\]\.fields\.customerNotes"; Replacement = '${1}localized: true, label: labels['"'"'viewing-requests'"'"'].fields.customerNotes' }
  @{ File = 'src\collections\ViewingRequests.ts'; Pattern = "(\{ name: 'nextAction', type: 'text', )admin: \{ width: '50%' \}"; Replacement = '${1}localized: true, admin: { width: "50%" }' }
  @{ File = 'src\collections\ViewingRequests.ts'; Pattern = "(\{ name: 'customerFeedback', type: 'textarea', )label: labels\['viewing-requests'\]\.fields\.customerFeedback"; Replacement = '${1}localized: true, label: labels['"'"'viewing-requests'"'"'].fields.customerFeedback' }
  @{ File = 'src\collections\ViewingRequests.ts'; Pattern = "(\{ name: 'internalNotes', type: 'textarea', )label: labels\['viewing-requests'\]\.fields\.internalNotes"; Replacement = '${1}localized: true, label: labels['"'"'viewing-requests'"'"'].fields.internalNotes' }

  @{ File = 'src\collections\AgentApplications.ts'; Pattern = "(\{ name: 'fullName', type: 'text', required: true, )admin: \{ width: '50%' \}"; Replacement = '${1}localized: true, admin: { width: "50%" }' }
  @{ File = 'src\collections\AgentApplications.ts'; Pattern = "(\{ name: 'phone', type: 'text', )admin: \{ width: '50%' \}"; Replacement = '${1}localized: true, admin: { width: "50%" }' }
  @{ File = 'src\collections\AgentApplications.ts'; Pattern = "(\{ name: 'agency', type: 'text', )label: labels\['agent-applications'\]\.fields\.agency"; Replacement = '${1}localized: true, label: labels['"'"'agent-applications'"'"'].fields.agency' }
  @{ File = 'src\collections\AgentApplications.ts'; Pattern = "(\{ name: 'location', type: 'text', )label: labels\['agent-applications'\]\.fields\.location"; Replacement = '${1}localized: true, label: labels['"'"'agent-applications'"'"'].fields.location' }
  @{ File = 'src\collections\AgentApplications.ts'; Pattern = "(\{ name: 'bio', type: 'textarea', )label: labels\['agent-applications'\]\.fields\.bio"; Replacement = '${1}localized: true, label: labels['"'"'agent-applications'"'"'].fields.bio' }
  @{ File = 'src\collections\AgentApplications.ts'; Pattern = "(\{ name: 'reviewNotes', type: 'textarea', )label: labels\['agent-applications'\]\.fields\.reviewNotes"; Replacement = '${1}localized: true, label: labels['"'"'agent-applications'"'"'].fields.reviewNotes' }

  @{ File = 'src\collections\SavedSearches.ts'; Pattern = "(\{ name: 'name', type: 'text', required: true, )admin: \{ width: '50%' \}"; Replacement = '${1}localized: true, admin: { width: "50%" }' }
  @{ File = 'src\collections\SavedSearches.ts'; Pattern = "(\{ name: 'propertyType', type: 'text', )admin: \{ width: '50%' \}"; Replacement = '${1}localized: true, admin: { width: "50%" }' }
  @{ File = 'src\collections\SavedSearches.ts'; Pattern = "(\{ name: 'location', type: 'text', )admin: \{ width: '50%' \}"; Replacement = '${1}localized: true, admin: { width: "50%" }' }

  @{ File = 'src\collections\Notifications.ts'; Pattern = "(\{ name: 'title', type: 'text', required: true, )index: true"; Replacement = '${1}localized: true, index: true' }
  @{ File = 'src\collections\Notifications.ts'; Pattern = "(\{ name: 'message', type: 'textarea', )label: labels\['notifications'\]\.fields\.message"; Replacement = '${1}localized: true, label: labels['"'"'notifications'"'"'].fields.message' }

  @{ File = 'src\collections\FeatureFlags.ts'; Pattern = "(\{ name: 'label', type: 'text', )label: labels\['feature-flags'\]\.fields\.label"; Replacement = '${1}localized: true, label: labels['"'"'feature-flags'"'"'].fields.label' }
  @{ File = 'src\collections\FeatureFlags.ts'; Pattern = "(\{ name: 'description', type: 'textarea', )label: labels\['feature-flags'\]\.fields\.description"; Replacement = '${1}localized: true, label: labels['"'"'feature-flags'"'"'].fields.description' }

  @{ File = 'src\collections\FollowUps.ts'; Pattern = "(\{ name: 'title', type: 'text', required: true, )admin: \{ width: '50%' \}"; Replacement = '${1}localized: true, admin: { width: "50%" }' }
  @{ File = 'src\collections\FollowUps.ts'; Pattern = "(\{ name: 'notes', type: 'textarea', )label: labels\['follow-ups'\]\.fields\.notes"; Replacement = '${1}localized: true, label: labels['"'"'follow-ups'"'"'].fields.notes' }
  @{ File = 'src\collections\FollowUps.ts'; Pattern = "(\{ name: 'nextAction', type: 'text', )admin: \{ width: '50%' \}"; Replacement = '${1}localized: true, admin: { width: "50%" }' }
  @{ File = 'src\collections\FollowUps.ts'; Pattern = "(\{ name: 'dueTime', type: 'text', )admin: \{ description: \{ en: '24h time, e\.g\. 17:00', ar: 'وقت بصيغة 24 ساعة، مثل: 17:00' \}, condition: \(data\) => data?\.kind === 'recurring', width: '50%' \}"; Replacement = '${1}localized: true, admin: { description: { en: "24h time, e.g. 17:00", ar: "وقت بصيغة 24 ساعة، مثل: 17:00" }, condition: (data) => data?.kind === '"'"'recurring'"'"', width: '"'"'50%'"'"' }' }

  @{ File = 'src\collections\AgentAvailability.ts'; Pattern = "(\{ name: 'timezone', type: 'text', defaultValue: 'Asia/Muscat', )admin: \{ width: '50%' \}"; Replacement = '${1}localized: true, admin: { width: "50%" }' }
  @{ File = 'src\collections\AgentAvailability.ts'; Pattern = "(\{ name: 'startTime', type: 'text', )label: labels\['agent-availability'\]\.fields\.startTime"; Replacement = '${1}localized: true, label: labels['"'"'agent-availability'"'"'].fields.startTime' }
  @{ File = 'src\collections\AgentAvailability.ts'; Pattern = "(\{ name: 'endTime', type: 'text', )label: labels\['agent-availability'\]\.fields\.endTime"; Replacement = '${1}localized: true, label: labels['"'"'agent-availability'"'"'].fields.endTime' }

  @{ File = 'src\collections\Media.ts'; Pattern = "(\{ name: 'alt', type: 'text', )label: labels\['media'\]\.fields\.alt"; Replacement = '${1}localized: true, label: labels['"'"'media'"'"'].fields.alt' }
  @{ File = 'src\collections\Media.ts'; Pattern = "(\{ name: 'caption', type: 'text', )label: labels\['media'\]\.fields\.caption"; Replacement = '${1}localized: true, label: labels['"'"'media'"'"'].fields.caption' }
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
