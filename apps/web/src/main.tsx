import '@fontsource/prata/cyrillic.css';
import '@fontsource/prata/latin.css';
import '@fontsource-variable/golos-text/index.css';
import './styles/tokens.css';
import './styles/base.css';
import './styles/shop.css';
import './styles/checkout.css';
import './styles/account.css';
import { QueryClientProvider } from '@tanstack/react-query';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router';
import { App } from './App';
import { queryClient } from './lib/api';
import { captureReferral } from './lib/referral';

captureReferral();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </QueryClientProvider>
  </StrictMode>,
);
