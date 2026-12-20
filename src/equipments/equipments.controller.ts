import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe.js';
import { EquipmentsService } from './equipments.service.js';
import {
  CreateEquipmentSchema,
  EquipmentIdSchema,
  QueryEquipmentsSchema,
  UpdateEquipmentSchema,
  type CreateEquipmentDto,
  type EquipmentIdDto,
  type QueryEquipmentsDto,
  type UpdateEquipmentDto,
} from './schemas/equipment.schema.js';

@Controller({ path: 'equipments', version: '1' })
export class EquipmentsController {
  constructor(private readonly service: EquipmentsService) {}

  @Get()
  findAll(
    @Query(new ZodValidationPipe(QueryEquipmentsSchema))
    query: QueryEquipmentsDto,
  ) {
    return this.service.findAll(query);
  }

  @Get(':id')
  findOne(@Param(new ZodValidationPipe(EquipmentIdSchema)) { id }: EquipmentIdDto) {
    return this.service.findOne(id);
  }

  @Post()
  create(
    @Body(new ZodValidationPipe(CreateEquipmentSchema))
    dto: CreateEquipmentDto,
  ) {
    return this.service.create(dto);
  }

  @Patch(':id')
  update(
    @Param(new ZodValidationPipe(EquipmentIdSchema)) { id }: EquipmentIdDto,
    @Body(new ZodValidationPipe(UpdateEquipmentSchema))
    dto: UpdateEquipmentDto,
  ) {
    return this.service.update(id, dto);
  }

  @Post(':id/borrow')
  @HttpCode(200)
  borrow(@Param(new ZodValidationPipe(EquipmentIdSchema)) { id }: EquipmentIdDto) {
    return this.service.borrow(id);
  }

  @Delete(':id')
  @HttpCode(204)
  async remove(
    @Param(new ZodValidationPipe(EquipmentIdSchema)) { id }: EquipmentIdDto,
  ): Promise<void> {
    await this.service.remove(id);
  }
}