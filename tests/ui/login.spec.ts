import { expect, test } from '@playwright/test';

const baseURL = 'https://superadmin-recycle-stg.unii.co.th/';

test('logs in with a phone number and OTP', async ({ page }) => {
  const phoneNumber = process.env.LOGIN_PHONE_NUMBER;
  const otp = process.env.LOGIN_OTP;

  if (!phoneNumber || !otp) {
    test.skip(true, 'Set LOGIN_PHONE_NUMBER and LOGIN_OTP to run this test.');
    return;
  }

  expect(otp).toMatch(/^\d{6}$/);

  await page.goto(baseURL);
  await expect(page.getByRole('heading', { name: 'เข้าสู่ระบบ', exact: true })).toBeVisible();

  await page.getByRole('textbox', { name: 'เบอร์โทรศัพท์', exact: true }).fill(phoneNumber);
  await page.getByRole('button', { name: 'ขอรหัส OTP', exact: true }).click();

  const otpDialog = page.getByRole('dialog');
  await expect(otpDialog).toBeVisible();
  const otpInput = otpDialog.getByRole('textbox');
  // The OTP widget reacts to key events for each digit rather than a single fill.
  await otpInput.fill(otp);
  await otpInput.press('Control+A');
  await otpInput.pressSequentially(otp, { delay: 100 });

  await expect(page).toHaveURL(/\/superadmin\/cms\/dashboard\/?$/);
  await expect(page.getByRole('button', { name: 'ออกจากระบบ', exact: true })).toBeVisible();
});
