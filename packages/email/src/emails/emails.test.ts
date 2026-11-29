import { render } from 'react-email';
import { expect, test } from 'vitest';
import { InviteToRecipeBook } from './InviteToRecipeBook.js';
import { RequestToJoinRecipeBookEmail } from './RequestToJoinRecipeBook.js';
import { ResetPassword } from './ResetPassword.js';
import { VerifyEmail } from './VerifyEmail.js';

test.for([
  ['password reset', ResetPassword, 'https://api.pangearecipes.com/auth/reset-password/token'],
  ['email verification', VerifyEmail, 'https://api.pangearecipes.com/auth/verify-email?token=t'],
] as const)('renders the %s email linking to its destination', async ([, Email, url]) => {
  const html = await render(Email({ url }));

  expect(html).toContain(`href="${url.replaceAll('&', '&amp;')}"`);
  expect(html).not.toContain('javascript:');
});

test('renders a recipe book invite with an escaped book name', async () => {
  const url = 'https://pangearecipes.com/app/recipe-books/1';
  const html = await render(InviteToRecipeBook({ url, recipeBookName: 'Soups <b>& stews</b>' }));

  expect(html).toContain(`href="${url}"`);
  expect(html).toContain('Soups &lt;b&gt;&amp; stews&lt;/b&gt;');
  expect(html).not.toContain('<b>& stews</b>');
});

test('renders a join request naming the requester and linking to the manager', async () => {
  const managerLink = 'https://pangearecipes.com/app/recipe-books/1/members';
  const html = await render(
    RequestToJoinRecipeBookEmail({
      recipeBookName: 'Weeknight Dinners',
      requesterName: 'Casey',
      managerLink,
    }),
  );

  expect(html).toContain('Casey');
  expect(html).toContain('Weeknight Dinners');
  expect(html).toContain(`href="${managerLink}"`);
});
