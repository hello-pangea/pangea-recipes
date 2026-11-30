import { Alert, Box, Button, Stack, Typography } from '@mui/material';
import { developmentPersonas, developmentSeedPassword } from '@repo/features/dev';
import { useSignIn } from './useSignIn';

function pickerErrorMessage(error: unknown) {
  const code =
    typeof error === 'object' && error !== null && 'code' in error ? error.code : undefined;

  return code === 'INVALID_EMAIL_OR_PASSWORD'
    ? 'That seeded user does not exist. Run `pnpm db:seed` and try again.'
    : 'Sign-in failed. Check that the API is running and try again.';
}

/**
 * One-click sign-in as a seeded development user. Rendered only in development
 * builds; it goes through the same email and password sign-in as the form.
 */
export function DevSignInPicker() {
  const signIn = useSignIn();

  return (
    <Box
      component="section"
      aria-labelledby="dev-sign-in-heading"
      sx={{
        mt: 3,
        p: 2,
        border: 1,
        borderStyle: 'dashed',
        borderColor: 'divider',
        borderRadius: 2,
      }}
    >
      <Typography id="dev-sign-in-heading" variant="subtitle2" component="h2">
        Sign in as a seeded user
      </Typography>
      <Typography variant="caption" color="text.secondary">
        Development only. Reset them with <code>pnpm db:seed</code>.
      </Typography>
      <Stack component="ul" spacing={1} sx={{ listStyle: 'none', p: 0, mt: 1.5, mb: 0 }}>
        {Object.values(developmentPersonas).map((persona) => (
          <li key={persona.email}>
            <Button
              variant="outlined"
              color="inherit"
              fullWidth
              disabled={signIn.isPending}
              loading={signIn.isPending && signIn.variables.email === persona.email}
              onClick={() => {
                signIn.mutate({ email: persona.email, password: developmentSeedPassword });
              }}
              sx={{ justifyContent: 'flex-start', textAlign: 'left', textTransform: 'none' }}
            >
              <Box sx={{ display: 'flex', flexDirection: 'column' }}>
                <span>{persona.name}</span>
                <Typography variant="caption" color="text.secondary">
                  {persona.summary}
                </Typography>
              </Box>
            </Button>
          </li>
        ))}
      </Stack>
      {signIn.isError && (
        <Alert severity="error" sx={{ mt: 1.5 }}>
          {pickerErrorMessage(signIn.error)}
        </Alert>
      )}
    </Box>
  );
}
