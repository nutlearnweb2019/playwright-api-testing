import { test, expect } from './fixtures';

import {
  createBooking,
  getToken,
  buildBooking,
  authHeader,
  uniqueName,
} from './helpers/booking.helper';
import { Booking } from './types/booking.types';

const newBooking: Booking = buildBooking();

// ---------- Tests ----------
test.describe('Restful-booker: Booking API', () => {

  test('TC01 - GET /booking ควรได้รายการ booking', async ({ request }) => {
    const response = await request.get('/booking');

    expect(response.status()).toBe(200);
    const body = await response.json();
    expect(Array.isArray(body)).toBeTruthy();
    expect(body[0]).toHaveProperty('bookingid');
  });

  test('TC02 - POST /booking ควรสร้าง booking ใหม่ได้', async ({ request }) => {
    // Act
    const response = await request.post('/booking', { data: newBooking });

    // Assert
    expect(response.status()).toBe(200);
    const body = await response.json();
    expect(typeof body.bookingid).toBe('number');
    expect(body.booking).toEqual(newBooking); // ข้อมูลที่ได้กลับมาต้องตรงกับที่ส่งไปทั้งก้อน
  });

  test('TC03 - GET /booking/:id ควรได้ข้อมูลตรงกับที่สร้างไว้', async ({ request }) => {
    // Arrange
    const bookingId = await createBooking(request);

    // Act
    const response = await request.get(`/booking/${bookingId}`);

    // Assert
    expect(response.status()).toBe(200);
    const body = await response.json();
    expect(body.firstname).toBe('Somchai');
    expect(body.lastname).toBe('Jaidee');
    expect(body.bookingdates.checkin).toBe('2025-01-01');
  });

  test('TC04 - PUT /booking/:id ควรแก้ไข booking ได้เมื่อมี token', async ({ request }) => {
    // Arrange
    const bookingId = await createBooking(request);
    const token = await getToken(request);
    const updatedBooking: Booking = { ...newBooking, firstname: 'Somsri', totalprice: 2000 };

    // Act
    const response = await request.put(`/booking/${bookingId}`, {
      headers: authHeader(token),
      data: updatedBooking,
    });

    // Assert
    expect(response.status()).toBe(200);
    const body = await response.json();
    expect(body.firstname).toBe('Somsri');
    expect(body.totalprice).toBe(2000);
  });

  test('TC05 - DELETE /booking/:id ควรลบได้ และ GET ซ้ำต้องได้ 404', async ({ request }) => {
    // Arrange
    const bookingId = await createBooking(request);
    const token = await getToken(request);

    // Act
    const deleteResponse = await request.delete(`/booking/${bookingId}`, {
      headers: authHeader(token),
    });

    // Assert
    expect(deleteResponse.status()).toBe(201); // API นี้ตอบ 201 เมื่อลบสำเร็จ
    const getResponse = await request.get(`/booking/${bookingId}`);
    expect(getResponse.status()).toBe(404);
  });

  test('TC06 - PUT ไม่มี token ควรถูกปฏิเสธ (403)', async ({ request }) => {
    // Arrange
    const bookingId = await createBooking(request);

    // Act
    const response = await request.put(`/booking/${bookingId}`, {
      data: { ...newBooking, firstname: 'Hacker' },
    });

    // Assert
    expect(response.status()).toBe(403);
  });

  test('CH01 - PATCH /booking/:id แก้เฉพาะ additionalneeds ได้ และ field อื่นไม่เปลี่ยน', async ({ request }) => {
    // Arrange
    const bookingId = await createBooking(request);
    const token = await getToken(request);
    const expected = { ...newBooking, additionalneeds: 'Late checkout' };

    // Act
    const response = await request.patch(`/booking/${bookingId}`, {
      headers: authHeader(token),
      data: { additionalneeds: 'Late checkout' },
    });

    // Assert 1: response ของ PATCH
    expect(response.status()).toBe(200);
    const body = await response.json();
    expect(body.additionalneeds).toBe('Late checkout');
    expect(body).toEqual(expected); // field อื่นต้องไม่ถูกเปลี่ยน

    // Assert 2: ยืนยันด้วย GET ว่าบันทึกจริง
    const getResponse = await request.get(`/booking/${bookingId}`);
    expect(getResponse.status()).toBe(200);
    expect(await getResponse.json()).toEqual(expected);
  });

  test('CH02 - GET /booking?firstname= ควรพบ booking ที่เพิ่งสร้าง', async ({ request }) => {
    // Arrange: สร้างชื่อที่ไม่ซ้ำกับใคร
    const uniqueFirstname = uniqueName('Somchai');
    const bookingId = await createBooking(request, { ...newBooking, firstname: uniqueFirstname });

    // Act
    const response = await request.get('/booking', {
      params: { firstname: uniqueFirstname },
    });

    // Assert
    expect(response.status()).toBe(200);
    const body: { bookingid: number }[] = await response.json();
    const ids = body.map((item) => item.bookingid);
    expect(ids).toContain(bookingId);
    expect(ids).toHaveLength(1); // ชื่อไม่ซ้ำ จึงควรพบแค่รายการเดียว
  });

  const invalidCredentials = [
  { caseName: 'รหัสผ่านผิด',        username: 'admin',  password: 'wrong-password' },
  { caseName: 'username ไม่มีในระบบ', username: 'nobody', password: 'password123' },
  { caseName: 'ค่าว่างทั้งคู่',        username: '',       password: '' },
  { caseName: 'ตัวพิมพ์ใหญ่ไม่ตรง',     username: 'ADMIN',  password: 'password123' },
];

  test.describe('CH03 - POST /auth: Invalid credentials', () => {
    for (const { caseName, username, password } of invalidCredentials) {
      test(`${caseName} ควรได้ Bad credentials และไม่มี token`, async ({ request }) => {
        const response = await request.post('/auth', {
          data: { username, password },
        });

        expect(response.status()).toBe(200);
        const body = await response.json();
        expect(body).toEqual({ reason: 'Bad credentials' });
        expect(body).not.toHaveProperty('token');
      });
    }
  });

    test.describe('Booking with cleanup', () => {
    const createdIds: number[] = [];

    test.afterEach(async ({ request, token }) => {
      for (const id of createdIds) {
        await request.delete(`/booking/${id}`, { headers: authHeader(token) });
      }

      createdIds.length = 0;
    });

    test('GET /booking/:id หลังสร้าง', async ({ request }) => {
      const id = await createBooking(request);
      createdIds.push(id);

      const response = await request.get(`/booking/${id}`);

      expect(response.status()).toBe(200);
    });
  });

});