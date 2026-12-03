import { test, expect } from '@playwright/test';

const BASE = 'https://jsonplaceholder.typicode.com';

test('GET /posts/1 ควรได้ post id 1', async ({ request }) => {
  const res = await request.get(`${BASE}/posts/1`);
  expect(res.status()).toBe(200);
  const body = await res.json();
  expect(body.id).toBe(1);
  expect(body).toHaveProperty('title');
});

test('POST /posts ควรได้ 201 และ id ใหม่', async ({ request }) => {
  const res = await request.post(`${BASE}/posts`, {
    data: { title: 'Hello', body: 'World', userId: 1 },
  });
  expect(res.status()).toBe(201);
  const body = await res.json();
  expect(body.id).toBe(101);
  expect(body.title).toBe('Hello');
});