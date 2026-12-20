import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma, type Equipment } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import type {
  CreateEquipmentDto,
  QueryEquipmentsDto,
  UpdateEquipmentDto,
} from './schemas/equipment.schema.js';

@Injectable()
export class EquipmentsService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll({ category, page, limit }: QueryEquipmentsDto) {
    const where = category ? { category } : {};

    return this.prisma.$transaction(async (tx) => {
      const total = await tx.equipment.count({ where });
      const totalPages = Math.ceil(total / limit);
      const data =
        page > totalPages
          ? []
          : await tx.equipment.findMany({
              where,
              skip: (page - 1) * limit,
              take: limit,
              orderBy: { id: 'asc' },
            });

      return {
        data: data.map((item) => this.toResponse(item)),
        meta: { page, limit, total, totalPages },
      };
    });
  }

  async findOne(id: number) {
    const item = await this.prisma.equipment.findUnique({ where: { id } });
    if (!item) throw new NotFoundException(`ไม่พบอุปกรณ์รหัส ${id}`);
    return this.toResponse(item);
  }

  async create(data: CreateEquipmentDto) {
    try {
      const item = await this.prisma.equipment.create({ data });
      return this.toResponse(item);
    } catch (error) {
      throw this.toHttpError(error);
    }
  }

  async update(id: number, data: UpdateEquipmentDto) {
    try {
      const item = await this.prisma.equipment.update({ where: { id }, data });
      return this.toResponse(item);
    } catch (error) {
      throw this.toHttpError(error, id);
    }
  }

  // ยืมอุปกรณ์: ลด stock ทีละ 1 โดยมีเงื่อนไข stock > 0 ในคำสั่งเดียว
  // กันการยืมเกินเมื่อมีคำขอพร้อมกัน
  async borrow(id: number) {
    const { count } = await this.prisma.equipment.updateMany({
      where: { id, stock: { gt: 0 } },
      data: { stock: { decrement: 1 } },
    });

    if (count === 0) {
      await this.findOne(id); // ถ้าไม่มี id นี้ จะโยน 404 ตรงนี้
      throw new BadRequestException({
        statusCode: 400,
        message: 'ไม่สามารถยืมได้ เนื่องจากอุปกรณ์ไม่มีในสต็อก',
        errors: [{ field: 'stock', message: 'stock เป็นศูนย์' }],
      });
    }

    return this.findOne(id);
  }

  async remove(id: number): Promise<void> {
    try {
      await this.prisma.equipment.delete({ where: { id } });
    } catch (error) {
      throw this.toHttpError(error, id);
    }
  }

  // Prisma คืนราคาเป็น Decimal แปลงเป็น number เพื่อให้ JSON ตรงสัญญาของ API
  private toResponse(item: Equipment) {
    return { ...item, pricePerDay: item.pricePerDay.toNumber() };
  }

  private toHttpError(error: unknown, id?: number): unknown {
    if (!(error instanceof Prisma.PrismaClientKnownRequestError)) {
      return error;
    }

    if (error.code === 'P2025' && id !== undefined) {
      return new NotFoundException(`ไม่พบอุปกรณ์รหัส ${id}`);
    }

    if (error.code === 'P2002') {
      return new ConflictException({
        statusCode: 409,
        message: 'ข้อมูลซ้ำกับรายการที่มีอยู่แล้ว',
        errors: [{ field: 'assetCode', message: 'assetCode นี้ถูกใช้ไปแล้ว' }],
      });
    }

    if (error.code === 'P2000') {
      const details = error.meta?.driverAdapterError as
        | { cause?: { column?: string } }
        | undefined;
      const column = details?.cause?.column ?? error.meta?.column_name;
      return new BadRequestException({
        statusCode: 400,
        message: 'ข้อมูลที่ส่งมาไม่ถูกต้อง',
        errors: [
          {
            field: typeof column === 'string' ? column : 'body',
            message: 'ข้อความยาวเกินขนาดที่ฐานข้อมูลรับได้',
          },
        ],
      });
    }

    return error;
  }
}