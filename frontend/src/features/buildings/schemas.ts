import { z } from 'zod'

export const createBuildingSchema = z.object({
  name: z.string().trim().min(2, 'Building name is required').max(150),
  code: z.string().trim().max(32).optional().or(z.literal('')),
  building_type: z.enum(['residential', 'commercial', 'mixed_use', 'industrial']),
  city: z.string().trim().max(100).optional().or(z.literal('')),
  address_line_1: z.string().trim().max(200).optional().or(z.literal('')),
})

export const createUnitSchema = z.object({
  unit_number: z.string().trim().min(1, 'Unit number is required').max(64),
  unit_type: z.enum([
    'apartment',
    'flat',
    'room',
    'office',
    'hall',
    'parking',
    'common_facility',
    'shop',
    'other',
  ]),
  area_sqft: z
    .string()
    .trim()
    .regex(/^\d+(\.\d{1,2})?$/, 'Enter a valid decimal area (e.g. 1250.50)'),
  occupants_count: z.number().int().min(0, 'Must be 0 or more').optional(),
  occupancy_status: z.enum(['occupied', 'vacant', 'under_maintenance', 'reserved']),
  billable: z.boolean(),
  floor_id: z.string().optional().or(z.literal('')),
  wing_id: z.string().optional().or(z.literal('')),
  region_id: z.string().optional().or(z.literal('')),
})

export type CreateBuildingFormValues = z.infer<typeof createBuildingSchema>
export type CreateUnitFormValues = z.infer<typeof createUnitSchema>
