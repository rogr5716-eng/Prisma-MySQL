import 'dotenv/config';
import { Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { PrismaMariaDb } from '@prisma/adapter-mariadb';
import { PrismaClient } from '../generated/prisma/client.js';

@Injectable()
export class PrismaService
  extends PrismaClient
  implements OnModuleInit, OnModuleDestroy
{
  constructor() {
    const databaseUrl = process.env.DATABASE_URL;
    if (!databaseUrl) throw new Error('ต้องกำหนด DATABASE_URL');

    const url = new URL(databaseUrl);

    super({
      adapter: new PrismaMariaDb({
        host: url.hostname,
        port: Number(url.port || 3306),
        user: decodeURIComponent(url.username),
        password: decodeURIComponent(url.password),
        database: url.pathname.slice(1),
        connectionLimit: 5,
        allowPublicKeyRetrieval: true, // ใช้เฉพาะเครื่อง dev
      }),
    });
  }

  async onModuleInit() {
    await this.$connect();
    await this.$queryRaw`SELECT 1`; // ทดสอบว่าต่อฐานข้อมูลได้จริงตั้งแต่ตอนเปิด server
  }

  async onModuleDestroy() {
    await this.$disconnect();
  }
}