import { APIRequestContext, expect } from '@playwright/test';
import { Booking, CreateBookingResponse } from '../types/booking.types';
import { env } from 'node:process';

/** สร้างข้อมูล booking ค่าเริ่มต้น และ override บาง field ได้ */
export function buildBooking(overrides: Partial<Booking> = {}): Booking {
  return {
    firstname: 'Somchai',
    lastname: 'Jaidee',
    totalprice: 1500,
    depositpaid: true,
    bookingdates: { checkin: '2025-01-01', checkout: '2025-01-05' },
    additionalneeds: 'Breakfast',
    ...overrides,
  };
}

/** สร้างชื่อที่ไม่ซ้ำ ใช้ป้องกันข้อมูลชนกับคนอื่น */
export function uniqueName(prefix = 'User'): string {
  return `${prefix}${Date.now()}${Math.floor(Math.random() * 1000)}`;
}

/** สร้าง booking ผ่าน API แล้วคืนค่า bookingid */
export async function createBooking(
  request: APIRequestContext,
  data: Booking = buildBooking(),
): Promise<number> {
  const response = await request.post('/booking', { data });
  expect(response.status(), 'createBooking ควรสำเร็จ').toBe(200);
  const body: CreateBookingResponse = await response.json();
  return body.bookingid;
}

/** ขอ token ด้วย credential ของ admin */
export async function getToken(request: APIRequestContext): Promise<string> {
  const response = await request.post('/auth', {
    data: {
      username: process.env.BOOKER_USER ?? 'admin',
      password: process.env.BOOKER_PASS ?? 'password123',
    },
  });
  expect(response.status(), 'getToken ควรสำเร็จ').toBe(200);
  const body = await response.json();
  expect(body.token, 'ควรได้ token กลับมา').toBeTruthy();
  return body.token;
}

/** สร้าง header สำหรับ endpoint ที่ต้องใช้ token */
export function authHeader(token: string): Record<string, string> {
  return { Cookie: `token=${token}` };
}