'use client';

import { useState, type ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ThemeProvider } from 'next-themes';
import { ToastProvider } from '@/components/ui/toast';
import { RewardLayer } from '@/components/rewards/RewardLayer';
import { ServiceWorker } from '@/components/pwa/ServiceWorker';
import { SoltarGiro } from '@/components/pwa/SoltarGiro';
import { AdsProvider } from '@/components/ads/AdsProvider';
import { ErrorReporter } from '@/components/ErrorReporter';
import { LugarActual } from '@/components/nav/LugarActual';

/**
 * Global client providers: theme (light/dark/system), server-state cache,
 * and the toast layer. i18n is provided separately by the server layout via
 * NextIntlClientProvider so messages are streamed with the page.
 */
export function Providers({ children }: { children: ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 60_000,
            gcTime: 5 * 60_000,
            refetchOnWindowFocus: false,
            retry: 1,
          },
        },
      }),
  );

  return (
    <ThemeProvider
      attribute="class"
      defaultTheme="dark"
      enableSystem
      disableTransitionOnChange
    >
      <QueryClientProvider client={queryClient}>
        <ToastProvider>
          <AdsProvider>
            {children}
            <RewardLayer />
            <ServiceWorker />
            <SoltarGiro />
            <ErrorReporter />
            <LugarActual />
          </AdsProvider>
        </ToastProvider>
      </QueryClientProvider>
    </ThemeProvider>
  );
}
