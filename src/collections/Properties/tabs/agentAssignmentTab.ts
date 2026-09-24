import type { Tab } from 'payload'
import { collections as labels } from '@/i18n'
import { fieldAdminOnly } from '@/access'

export const agentAssignmentTab: Tab = {
  label: labels['properties'].tabs.agentAssignment,
  fields: [
    {
      type: 'row',
      fields: [
        { name: 'project', type: 'relationship', label: labels['properties'].fields['project'], relationTo: 'projects', index: true, admin: { width: '50%', description: labels['properties'].descriptions['project'] } },
        { name: 'developer', type: 'relationship', label: labels['properties'].fields['developer'], relationTo: 'developers', index: true, admin: { width: '50%', description: labels['properties'].descriptions['developer'] } },
      ],
    },
    {
      name: 'agentAssignments',
      type: 'array',
      label: labels['properties'].tabs.assignedAgents,
      admin: { description: labels['properties'].descriptions['agentAssignments'] },
      fields: [
        { name: 'agent', type: 'relationship', label: labels['properties'].fields['agentAssignments.agent'], relationTo: 'users', required: true, filterOptions: { role: { equals: 'agent' } }, admin: { description: labels['properties'].descriptions['agentAssignments.agent'] } },
        {
          name: 'assignmentType',
          type: 'select',
          label: labels['properties'].fields['agentAssignments.assignmentType'],
          options: [
            { label: labels['properties'].options['agentAssignments.assignmentType']['primary'], value: 'primary' },
            { label: labels['properties'].options['agentAssignments.assignmentType']['secondary'], value: 'secondary' },
          ],
          defaultValue: 'primary',
          admin: { description: labels['properties'].descriptions['agentAssignments.assignmentType'] },
        },
         { name: 'assignedBy', type: 'relationship', label: labels['properties'].fields['agentAssignments.assignedBy'], relationTo: 'users', access: { create: fieldAdminOnly, update: fieldAdminOnly }, admin: { description: labels['properties'].descriptions['agentAssignments.assignedBy'] } },
         { name: 'assignedAt', type: 'date', label: labels['properties'].fields['agentAssignments.assignedAt'], access: { create: fieldAdminOnly, update: fieldAdminOnly }, admin: { description: labels['properties'].descriptions['agentAssignments.assignedAt'] } },
        { name: 'isPrimary', type: 'checkbox', label: labels['properties'].fields['agentAssignments.isPrimary'], defaultValue: true, admin: { description: labels['properties'].descriptions['agentAssignments.isPrimary'] } },
      ],
      hooks: {
        beforeChange: [
          ({ value }) => {
            if (Array.isArray(value)) {
              let seenPrimary = false
              return value.map((row: any) => {
                const isPrimary = row.assignmentType === 'primary' || row.isPrimary
                if (isPrimary && !seenPrimary) {
                  seenPrimary = true
                  return { ...row, isPrimary: true }
                }
                return { ...row, isPrimary: false }
              })
            }
            return value
          },
        ],
      },
    },
    {
      name: 'assignedAgent',
      type: 'relationship',
      label: labels['properties'].fields['assignedAgent'],
      relationTo: 'users',
      index: true,
      access: { create: fieldAdminOnly, update: fieldAdminOnly },
      filterOptions: { role: { equals: 'agent' } },
      admin: { description: labels['properties'].descriptions['assignedAgent'] },
    },
    {
      type: 'row',
      fields: [
        { name: 'ownerId', type: 'relationship', label: labels['properties'].fields['ownerId'], relationTo: 'users', access: { create: fieldAdminOnly, read: fieldAdminOnly, update: fieldAdminOnly }, admin: { width: '50%', description: labels['properties'].descriptions['ownerId'] } },
        {
          name: 'ownerType',
          type: 'select',
          label: labels['properties'].fields['ownerType'],
          options: [
            { label: labels['properties'].options['ownerType']['individual'], value: 'individual' },
            { label: labels['properties'].options['ownerType']['company'], value: 'company' },
            { label: labels['properties'].options['ownerType']['developer'], value: 'developer' },
          ],
          access: { create: fieldAdminOnly, read: fieldAdminOnly, update: fieldAdminOnly },
          admin: { width: '50%', description: labels['properties'].descriptions['ownerType'] },
        },
      ],
    },
    {
      type: 'collapsible',
      label: labels['properties'].tabs.legalReferences,
      admin: { initCollapsed: true },
      fields: [
        {
          type: 'row',
          fields: [
            { name: 'titleDeedReference', type: 'text', label: labels['properties'].fields['titleDeedReference'], access: { create: fieldAdminOnly, read: fieldAdminOnly, update: fieldAdminOnly }, admin: { width: '50%', description: labels['properties'].descriptions['titleDeedReference'] } },
            { name: 'municipalityReference', type: 'text', label: labels['properties'].fields['municipalityReference'], access: { create: fieldAdminOnly, read: fieldAdminOnly, update: fieldAdminOnly }, admin: { width: '50%', description: labels['properties'].descriptions['municipalityReference'] } },
          ],
        },
        {
          type: 'row',
          fields: [
            { name: 'propertyRegistrationNumber', type: 'text', label: labels['properties'].fields['propertyRegistrationNumber'], access: { create: fieldAdminOnly, read: fieldAdminOnly, update: fieldAdminOnly }, admin: { width: '50%', description: labels['properties'].descriptions['propertyRegistrationNumber'] } },
            { name: 'ownerReference', type: 'text', label: labels['properties'].fields['ownerReference'], access: { create: fieldAdminOnly, read: fieldAdminOnly, update: fieldAdminOnly }, admin: { width: '50%', description: labels['properties'].descriptions['ownerReference'] } },
          ],
        },
        {
          name: 'legalStatus',
          type: 'select',
          label: labels['properties'].fields['legalStatus'],
          options: [
            { label: labels['properties'].options['legalStatus']['clear'], value: 'clear' },
            { label: labels['properties'].options['legalStatus']['disputed'], value: 'disputed' },
            { label: labels['properties'].options['legalStatus']['pending'], value: 'pending' },
          ],
          access: { create: fieldAdminOnly, read: fieldAdminOnly, update: fieldAdminOnly },
          admin: { description: labels['properties'].descriptions['legalStatus'] },
        },
      ],
    },
  ],
}
