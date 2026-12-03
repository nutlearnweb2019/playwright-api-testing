import { test, expect } from '@playwright/test';

test('GET /booking - ควรได้รายการ booking กลับมา', async ({ request }) => {
  // Act
  const response = await request.get('/booking');

  // Assert
  expect(response.status()).toBe(200);

  const body = await response.json();
  expect(Array.isArray(body)).toBeTruthy();
  expect(body.length).toBeGreaterThan(0);
  expect(body[0]).toHaveProperty('bookingid');
});