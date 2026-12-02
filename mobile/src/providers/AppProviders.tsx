import React from 'react';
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
        <AuthProvider>
          <MetaProvider>
            <FavoritesProvider>
              <NotificationsProvider>{children}</NotificationsProvider>
            </FavoritesProvider>
          </MetaProvider>
        </AuthProvider>
      </LanguageProvider>
    </ThemeProvider>
  );
}
