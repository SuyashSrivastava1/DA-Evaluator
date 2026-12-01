import React from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useAuthStore } from './store/authStore.js';
import { LoginPage } from './pages/LoginPage.js';
import { DashboardPage } from './pages/DashboardPage.js';
import { Navbar } from './components/Navbar.js';
import { Sidebar } from './components/Sidebar.js';

// Setup TanStack React Query Client
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      retry: 1,
      staleTime: 30000,
    },
  },
});

export const App: React.FC = () => {
  const { user, token } = useAuthStore();

  return (
    <QueryClientProvider client={queryClient}>
      {!user || !token ? (
        <LoginPage />
      ) : (
        <div className="min-h-screen flex flex-col bg-slate-50">
          <Navbar />
          <div className="flex-1 flex">
            <Sidebar />
            <main className="flex-1 flex flex-col overflow-y-auto">
              <DashboardPage />
            </main>
          </div>
        </div>
      )}
    </QueryClientProvider>
  );
};

export default App;

