import { test as base } from '@playwright/test';
import { getToken } from './helpers/booking.helper';

type ApiFixtures = {
  token: string;
};

export const test = base.extend<ApiFixtures>({
  token: async ({ request }, use) => {
    const token = await getToken(request); // setup
    await use(token);                      // ส่ง token ให้เทสต์ใช้งาน
    // ถ้ามีงาน teardown ให้เขียนหลังบรรทัดนี้
  },
});

export { expect } from '@playwright/test';