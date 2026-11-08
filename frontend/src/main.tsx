/**
 * FILE: main.tsx - the entry point of the frontend: it mounts React on the page.
 * The order of the wrappers matters: each one makes something available to everything inside it.
 *   QueryClientProvider -> data fetching and cache (TanStack Query)
 *   BrowserRouter       -> URLs and navigation (React Router)
 *   AuthProvider        -> "who is logged in" for every page (it needs the router, so it goes inside it)
 */
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App';
import { AuthProvider } from './context/AuthContext';
import './index.css';

// retry: 1 -> one automatic retry on failure. refetchOnWindowFocus: false -> don't reload data every time the tab is focused.
const queryClient = new QueryClient({ defaultOptions: { queries: { retry: 1, refetchOnWindowFocus: false } } });

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <AuthProvider>
          <App />
        </AuthProvider>
      </BrowserRouter>
    </QueryClientProvider>
  </React.StrictMode>,
);
