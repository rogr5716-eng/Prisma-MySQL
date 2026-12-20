import { z } from 'zod';

// Query string มาเป็น string เสมอ จึงต้องใช้ coerce
export const QueryEquipmentsSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
  category: z.string().trim().min(1).optional(),
});

const EquipmentBase = z.strictObject({
  name: z
    .string()
    .trim()
    .min(1, 'name ต้องไม่เป็นข้อความว่าง')
    .max(120, 'name ต้องยาวไม่เกิน 120 อักขระ'),
  assetCode: z
    .string()
    .trim()
    .min(1, 'assetCode ต้องไม่เป็นข้อความว่าง')
    .max(20, 'assetCode ต้องยาวไม่เกิน 20 อักขระ')
    .optional(),
  category: z
    .string()
    .trim()
    .min(1, 'category ต้องไม่เป็นข้อความว่าง')
    .max(30, 'category ต้องยาวไม่เกิน 30 อักขระ'),
  pricePerDay: z
    .number('pricePerDay ต้องเป็นตัวเลข')
    .min(0, 'pricePerDay ต้องไม่ติดลบ')
    .max(99_999_999.99, 'pricePerDay เกินค่าสูงสุดของชนิด DECIMAL(10,2)'),
  stock: z
    .number('stock ต้องเป็นตัวเลข')
    .int('stock ต้องเป็นจำนวนเต็ม')
    .min(0, 'stock ต้องไม่ติดลบ')
    .max(2_147_483_647, 'stock เกินค่าสูงสุดของชนิด INT')
    .optional(),
});

export const CreateEquipmentSchema = EquipmentBase;

// PATCH: ส่งมาแค่บางเขตข้อมูลได้ (ไม่มี default จึง partial ได้อย่างปลอดภัย)
export const UpdateEquipmentSchema = EquipmentBase.partial().refine(
  (v) => Object.keys(v).length > 0,
  { message: 'ต้องส่งข้อมูลอย่างน้อย 1 เขตข้อมูล' },
);

export const EquipmentIdSchema = z.object({
  id: z
    .string()
    .regex(/^-?\d+$/, 'id ต้องเป็นจำนวนเต็ม')
    .transform(Number)
    .pipe(
      z
        .number()
        .int()
        .min(-2_147_483_648, 'id อยู่นอกช่วงของชนิด INT')
        .max(2_147_483_647, 'id อยู่นอกช่วงของชนิด INT'),
    ),
});

export type QueryEquipmentsDto = z.infer<typeof QueryEquipmentsSchema>;
export type CreateEquipmentDto = z.infer<typeof CreateEquipmentSchema>;
export type UpdateEquipmentDto = z.infer<typeof UpdateEquipmentSchema>;
export type EquipmentIdDto = z.infer<typeof EquipmentIdSchema>;