import { expect, test, type Page } from '@playwright/test';
import { developmentPersonas, developmentSeedPassword } from '@repo/features/dev';

async function signIn(page: Page, email: string) {
  await page.goto('/sign-in', { waitUntil: 'networkidle' });
  await page.getByRole('textbox', { name: 'Email' }).fill(email);
  await page.getByRole('textbox', { name: 'Password' }).fill(developmentSeedPassword);
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
}

test('a seeded user signs in and sees their recipes and books', async ({ page }) => {
  await signIn(page, developmentPersonas.avery.email);

  await expect(page).toHaveURL(/\/app\/recipes$/);
  await expect(page.getByRole('heading', { level: 1, name: 'My Recipes' })).toBeVisible();
  await expect(page.getByText('Roasted Autumn Squash Soup')).toBeVisible();
  await expect(page.getByRole('link', { name: 'Weeknight Dinners' })).toBeVisible();
});

test('a viewer of a shared book sees its recipes', async ({ page }) => {
  await signIn(page, developmentPersonas.casey.email);

  await page.getByRole('link', { name: 'Weeknight Dinners' }).click();
  await expect(page.getByText('Tofu and Bell Pepper Stir-Fry')).toBeVisible();
});
