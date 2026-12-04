import React from 'react';
import { AlertProvider } from './AlertProvider';
import { AuthProvider } from './AuthProvider';
import { FavoritesProvider } from './FavoritesProvider';
import { LanguageProvider } from './LanguageProvider';
import { MetaProvider } from './MetaProvider';
import { NotificationsProvider } from './NotificationsProvider';
import { ThemeProvider } from './ThemeProvider';

export function AppProviders({ children }: { children: React.ReactNode }) {
  return (
    <ThemeProvider>
      <LanguageProvider>
        <AlertProvider>
          <AuthProvider>
            <MetaProvider>
              <FavoritesProvider>
                <NotificationsProvider>{children}</NotificationsProvider>
              </FavoritesProvider>
            </MetaProvider>
          </AuthProvider>
        </AlertProvider>
      </LanguageProvider>
    </ThemeProvider>
  );
}
