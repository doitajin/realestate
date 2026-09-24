import type { Tab } from 'payload'
import { collections as labels } from '@/i18n'

export const buildingDetailsTab: Tab = {
  label: labels['properties'].tabs.buildingDetails,
  fields: [
    {
      type: 'row',
      fields: [
        { name: 'numberOfFloors', type: 'number', label: labels['properties'].fields['numberOfFloors'], min: 0, admin: { width: '50%', description: labels['properties'].descriptions['numberOfFloors'] } },
        { name: 'numberOfUnits', type: 'number', label: labels['properties'].fields['numberOfUnits'], min: 0, admin: { width: '50%', description: labels['properties'].descriptions['numberOfUnits'] } },
      ],
    },
    {
      type: 'row',
      fields: [
        { name: 'numberOfParkingSpaces', type: 'number', label: labels['properties'].fields['numberOfParkingSpaces'], min: 0, admin: { width: '50%', description: labels['properties'].descriptions['numberOfParkingSpaces'] } },
        {
          name: 'buildingCondition',
          type: 'select',
          label: labels['properties'].fields['buildingCondition'],
          options: [
            { label: labels['properties'].options['buildingCondition']['excellent'], value: 'excellent' },
            { label: labels['properties'].options['buildingCondition']['good'], value: 'good' },
            { label: labels['properties'].options['buildingCondition']['fair'], value: 'fair' },
            { label: labels['properties'].options['buildingCondition']['poor'], value: 'poor' },
          ],
          admin: { width: '50%', description: labels['properties'].descriptions['buildingCondition'] },
        },
      ],
    },
    {
      type: 'row',
      fields: [
        { name: 'elevatorCount', type: 'number', label: labels['properties'].fields['elevatorCount'], min: 0, admin: { width: '50%', description: labels['properties'].descriptions['elevatorCount'] } },
        { name: 'yearBuilt', type: 'number', label: labels['properties'].fields['yearBuilt'], admin: { width: '50%', description: labels['properties'].descriptions['yearBuilt'] } },
      ],
    },
    {
      type: 'row',
      fields: [
        { name: 'yearRenovated', type: 'number', label: labels['properties'].fields['yearRenovated'], admin: { width: '50%', description: labels['properties'].descriptions['yearRenovated'] } },
        {
          name: 'constructionStatus',
          type: 'select',
          label: labels['properties'].fields['constructionStatus'],
          options: [
            { label: labels['properties'].options['constructionStatus']['ready'], value: 'ready' },
            { label: labels['properties'].options['constructionStatus']['under_construction'], value: 'under_construction' },
            { label: labels['properties'].options['constructionStatus']['off_plan'], value: 'off_plan' },
            { label: labels['properties'].options['constructionStatus']['renovation'], value: 'renovation' },
          ],
          admin: { width: '50%', description: labels['properties'].descriptions['constructionStatus'] },
        },
      ],
    },
    {
      type: 'row',
      fields: [
        {
          name: 'constructionQuality',
          type: 'select',
          label: labels['properties'].fields['constructionQuality'],
          options: [
            { label: labels['properties'].options['constructionQuality']['standard'], value: 'standard' },
            { label: labels['properties'].options['constructionQuality']['high'], value: 'high' },
            { label: labels['properties'].options['constructionQuality']['luxury'], value: 'luxury' },
          ],
          admin: { width: '50%', description: labels['properties'].descriptions['constructionQuality'] },
        },
        { name: 'architect', type: 'text', label: labels['properties'].fields['architect'], admin: { width: '50%', description: labels['properties'].descriptions['architect'] } },
      ],
    },
    {
      type: 'row',
      fields: [
        {
          name: 'furnishing',
          type: 'select',
          label: labels['properties'].fields['furnishing'],
          options: [
            { label: labels['properties'].options['furnishing']['unfurnished'], value: 'unfurnished' },
            { label: labels['properties'].options['furnishing']['semi_furnished'], value: 'semi_furnished' },
            { label: labels['properties'].options['furnishing']['fully_furnished'], value: 'fully_furnished' },
          ],
          admin: { width: '50%', description: labels['properties'].descriptions['furnishing'] },
        },
        { name: 'furnishingDescription', type: 'textarea', label: labels['properties'].fields['furnishingDescription'], localized: true, admin: { width: '50%', description: labels['properties'].descriptions['furnishingDescription'] } },
      ],
    },
    {
      type: 'row',
      fields: [
        { name: 'floorNumberLevel', type: 'number', label: labels['properties'].fields['floorNumberLevel'], admin: { width: '50%', description: labels['properties'].descriptions['floorNumberLevel'] } },
        { name: 'totalFloors', type: 'number', label: labels['properties'].fields['totalFloors'], min: 0, admin: { width: '50%', description: labels['properties'].descriptions['totalFloors'] } },
      ],
    },
    {
      type: 'row',
      fields: [
        { name: 'tower', type: 'text', label: labels['properties'].fields['tower'], admin: { width: '50%', description: labels['properties'].descriptions['tower'] } },
        { name: 'buildingBlock', type: 'text', label: labels['properties'].fields['buildingBlock'], admin: { width: '50%', description: labels['properties'].descriptions['buildingBlock'] } },
      ],
    },
    {
      name: 'floorPlanAvailable',
      type: 'checkbox',
      label: labels['properties'].fields['floorPlanAvailable'],
      admin: { description: labels['properties'].descriptions['floorPlanAvailable'] },
    },
    {
      type: 'row',
      fields: [
        {
          name: 'orientation',
          type: 'select',
          label: labels['properties'].fields['orientation'],
          options: [
            { label: labels['properties'].options['orientation']['north'], value: 'north' },
            { label: labels['properties'].options['orientation']['south'], value: 'south' },
            { label: labels['properties'].options['orientation']['east'], value: 'east' },
            { label: labels['properties'].options['orientation']['west'], value: 'west' },
            { label: labels['properties'].options['orientation']['north_east'], value: 'north_east' },
            { label: labels['properties'].options['orientation']['north_west'], value: 'north_west' },
            { label: labels['properties'].options['orientation']['south_east'], value: 'south_east' },
            { label: labels['properties'].options['orientation']['south_west'], value: 'south_west' },
          ],
          admin: { width: '50%', description: labels['properties'].descriptions['orientation'] },
        },
        {
          name: 'viewType',
          type: 'select',
          label: labels['properties'].fields['viewType'],
          hasMany: true,
          options: [
            { label: labels['properties'].options['viewType']['sea'], value: 'sea' },
            { label: labels['properties'].options['viewType']['mountain'], value: 'mountain' },
            { label: labels['properties'].options['viewType']['garden'], value: 'garden' },
            { label: labels['properties'].options['viewType']['pool'], value: 'pool' },
            { label: labels['properties'].options['viewType']['city'], value: 'city' },
            { label: labels['properties'].options['viewType']['street'], value: 'street' },
            { label: labels['properties'].options['viewType']['community'], value: 'community' },
            { label: labels['properties'].options['viewType']['park'], value: 'park' },
          ],
          admin: { width: '50%', description: labels['properties'].descriptions['viewType'] },
        },
      ],
    },
  ],
}
