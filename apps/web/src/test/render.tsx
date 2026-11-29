import { ThemeProvider } from '@mui/material/styles';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { ReactElement, ReactNode } from 'react';
import { render, type ComponentRenderOptions } from 'vitest-browser-react';
import { color } from '#/theme/colors';
import { getTheme } from '#/theme/theme';

export function createTestQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });
}

const theme = getTheme(color.indigo);

export async function renderWithProviders(
  ui: ReactElement,
  options?: Omit<ComponentRenderOptions, 'wrapper'> & { queryClient?: QueryClient },
) {
  const { queryClient = createTestQueryClient(), ...renderOptions } = options ?? {};

  function Wrapper({ children }: { children: ReactNode }) {
    return (
      <QueryClientProvider client={queryClient}>
        <ThemeProvider theme={theme}>{children}</ThemeProvider>
      </QueryClientProvider>
    );
  }

  return {
    queryClient,
    ...(await render(ui, { ...renderOptions, wrapper: Wrapper })),
  };
}
