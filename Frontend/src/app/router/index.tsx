import { createBrowserRouter, Navigate } from 'react-router-dom';
import { AppShell } from '../layout/AppShell';
import { ErrorBoundary } from './ErrorBoundary';
import { useAuth } from '../providers/AuthProvider';

import Home from '@/pages/Home';
import Chat from '@/pages/Chat';
import Documents from '@/pages/Documents';
import Settings from '@/pages/Settings';
import Login from '@/pages/Login';

import Landing from '@/pages/Landing';

function RequireAuth() {
  const { isAuthenticated } = useAuth();
  if (!isAuthenticated) {
    return <Navigate to="/" replace />;
  }
  return <AppShell />;
}

function RootIndex() {
  const { isAuthenticated } = useAuth();
  return isAuthenticated ? <Navigate to="/dashboard" replace /> : <Landing />;
}

export const router = createBrowserRouter([
  {
    path: '/',
    errorElement: <ErrorBoundary />,
    children: [
      { 
        index: true, 
        element: <RootIndex />
      },
      {
        path: 'login',
        element: <Login />,
      },
      {
        path: '/',
        element: <RequireAuth />,
        children: [
          { path: 'dashboard', element: <Home /> },
          { path: 'chat/:conversationId?', element: <Chat /> },
          { path: 'documents', element: <Documents /> },
          { path: 'settings', element: <Settings /> },
        ]
      }
    ],
  },
]);
