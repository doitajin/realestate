import type { Tab } from 'payload'
import { collections as labels } from '@/i18n'

export const roomsSpacesTab: Tab = {
  label: labels['properties'].tabs.roomsSpaces,
  fields: [
    {
      type: 'row',
      fields: [
        { name: 'bedrooms', type: 'number', label: labels['properties'].fields['bedrooms'], min: 0, index: true, admin: { width: '50%', description: labels['properties'].descriptions['bedrooms'] } },
        { name: 'masterBedrooms', type: 'number', label: labels['properties'].fields['masterBedrooms'], min: 0, admin: { width: '50%', description: labels['properties'].descriptions['masterBedrooms'] } },
      ],
    },
    {
      type: 'row',
      fields: [
        { name: 'bathrooms', type: 'number', label: labels['properties'].fields['bathrooms'], min: 0, index: true, admin: { width: '50%', description: labels['properties'].descriptions['bathrooms'] } },
        { name: 'guestBathrooms', type: 'number', label: labels['properties'].fields['guestBathrooms'], min: 0, admin: { width: '50%', description: labels['properties'].descriptions['guestBathrooms'] } },
      ],
    },
    {
      type: 'row',
      fields: [
        { name: 'livingRooms', type: 'number', label: labels['properties'].fields['livingRooms'], min: 0, admin: { width: '50%', description: labels['properties'].descriptions['livingRooms'] } },
        { name: 'diningRooms', type: 'number', label: labels['properties'].fields['diningRooms'], min: 0, admin: { width: '50%', description: labels['properties'].descriptions['diningRooms'] } },
      ],
    },
    {
      type: 'row',
      fields: [
        { name: 'kitchens', type: 'number', label: labels['properties'].fields['kitchens'], min: 0, admin: { width: '50%', description: labels['properties'].descriptions['kitchens'] } },
        { name: 'maidRooms', type: 'number', label: labels['properties'].fields['maidRooms'], min: 0, admin: { width: '50%', description: labels['properties'].descriptions['maidRooms'] } },
      ],
    },
    {
      type: 'row',
      fields: [
        { name: 'maidBathrooms', type: 'number', label: labels['properties'].fields['maidBathrooms'], min: 0, admin: { width: '50%', description: labels['properties'].descriptions['maidBathrooms'] } },
        { name: 'studyRooms', type: 'number', label: labels['properties'].fields['studyRooms'], min: 0, admin: { width: '50%', description: labels['properties'].descriptions['studyRooms'] } },
      ],
    },
    {
      type: 'row',
      fields: [
        { name: 'storageRooms', type: 'number', label: labels['properties'].fields['storageRooms'], min: 0, admin: { width: '50%', description: labels['properties'].descriptions['storageRooms'] } },
        { name: 'laundryRooms', type: 'number', label: labels['properties'].fields['laundryRooms'], min: 0, admin: { width: '50%', description: labels['properties'].descriptions['laundryRooms'] } },
      ],
    },
    {
      name: 'parkingSpaces',
      type: 'number',
      label: labels['properties'].fields['parkingSpaces'],
      min: 0,
      admin: { description: labels['properties'].descriptions['parkingSpaces'] },
    },
    {
      type: 'collapsible',
      label: labels['properties'].tabs.commercialSpaces,
      admin: { initCollapsed: true, condition: (data) => data?.category === 'commercial' },
      fields: [
        {
          type: 'row',
          fields: [
            { name: 'officeRooms', type: 'number', label: labels['properties'].fields['officeRooms'], min: 0, admin: { condition: (data) => data?.category === 'commercial', width: '50%', description: labels['properties'].descriptions['officeRooms'] } },
            { name: 'retailArea', type: 'number', label: labels['properties'].fields['retailArea'], min: 0, admin: { condition: (data) => data?.category === 'commercial', width: '50%', description: labels['properties'].descriptions['retailArea'] } },
          ],
        },
        {
          type: 'row',
          fields: [
            { name: 'warehouseArea', type: 'number', label: labels['properties'].fields['warehouseArea'], min: 0, admin: { condition: (data) => data?.category === 'commercial', width: '50%', description: labels['properties'].descriptions['warehouseArea'] } },
            { name: 'showroomArea', type: 'number', label: labels['properties'].fields['showroomArea'], min: 0, admin: { condition: (data) => data?.category === 'commercial', width: '50%', description: labels['properties'].descriptions['showroomArea'] } },
          ],
        },
        {
          type: 'row',
          fields: [
            { name: 'loadingBays', type: 'number', label: labels['properties'].fields['loadingBays'], min: 0, admin: { condition: (data) => data?.category === 'commercial', width: '50%', description: labels['properties'].descriptions['loadingBays'] } },
            { name: 'ceilingHeight', type: 'number', label: labels['properties'].fields['ceilingHeight'], min: 0, admin: { condition: (data) => data?.category === 'commercial', width: '50%', description: labels['properties'].descriptions['ceilingHeight'] } },
          ],
        },
        { name: 'powerCapacity', type: 'number', label: labels['properties'].fields['powerCapacity'], min: 0, admin: { condition: (data) => data?.category === 'commercial', description: labels['properties'].descriptions['powerCapacity'] } },
      ],
    },
    {
      type: 'collapsible',
      label: labels['properties'].tabs.landDetails,
      admin: { initCollapsed: true, condition: (data) => data?.category === 'land' },
      fields: [
        {
          type: 'row',
          fields: [
            { name: 'plotNumber', type: 'text', label: labels['properties'].fields['plotNumber'], admin: { condition: (data) => data?.category === 'land', width: '50%', description: labels['properties'].descriptions['plotNumber'] } },
            {
              name: 'landUse',
              type: 'select',
              label: labels['properties'].fields['landUse'],
              options: [
                { label: labels['properties'].options['landUse']['residential'], value: 'residential' },
                { label: labels['properties'].options['landUse']['commercial'], value: 'commercial' },
                { label: labels['properties'].options['landUse']['industrial'], value: 'industrial' },
                { label: labels['properties'].options['landUse']['agricultural'], value: 'agricultural' },
                { label: labels['properties'].options['landUse']['mixed_use'], value: 'mixed_use' },
              ],
              admin: { condition: (data) => data?.category === 'land', width: '50%', description: labels['properties'].descriptions['landUse'] },
            },
          ],
        },
        {
          type: 'row',
          fields: [
            { name: 'zoning', type: 'text', label: labels['properties'].fields['zoning'], admin: { condition: (data) => data?.category === 'land', width: '50%', description: labels['properties'].descriptions['zoning'] } },
            { name: 'frontage', type: 'number', label: labels['properties'].fields['frontage'], min: 0, admin: { condition: (data) => data?.category === 'land', width: '50%', description: labels['properties'].descriptions['frontage'] } },
          ],
        },
        {
          type: 'row',
          fields: [
            { name: 'depth', type: 'number', label: labels['properties'].fields['depth'], min: 0, admin: { condition: (data) => data?.category === 'land', width: '50%', description: labels['properties'].descriptions['depth'] } },
            { name: 'roadWidth', type: 'number', label: labels['properties'].fields['roadWidth'], min: 0, admin: { condition: (data) => data?.category === 'land', width: '50%', description: labels['properties'].descriptions['roadWidth'] } },
          ],
        },
        {
          type: 'row',
          fields: [
            { name: 'numberOfRoads', type: 'number', label: labels['properties'].fields['numberOfRoads'], min: 0, admin: { condition: (data) => data?.category === 'land', width: '50%', description: labels['properties'].descriptions['numberOfRoads'] } },
            { name: 'cornerPlot', type: 'checkbox', label: labels['properties'].fields['cornerPlot'], admin: { condition: (data) => data?.category === 'land', width: '50%', description: labels['properties'].descriptions['cornerPlot'] } },
          ],
        },
        {
          type: 'row',
          fields: [
            { name: 'buildableArea', type: 'number', label: labels['properties'].fields['buildableArea'], min: 0, admin: { condition: (data) => data?.category === 'land', width: '50%', description: labels['properties'].descriptions['buildableArea'] } },
            { name: 'far', type: 'number', label: labels['properties'].fields['far'], min: 0, admin: { condition: (data) => data?.category === 'land', width: '50%', description: labels['properties'].descriptions['far'] } },
          ],
        },
        { name: 'allowedFloors', type: 'number', label: labels['properties'].fields['allowedFloors'], min: 0, admin: { condition: (data) => data?.category === 'land', description: labels['properties'].descriptions['allowedFloors'] } },
      ],
    },
  ],
}
