import { createBrowserRouter, Navigate } from 'react-router-dom';
import { AppShell } from '../layout/AppShell';
import { ErrorBoundary } from './ErrorBoundary';
import { useAuth } from '../providers/AuthProvider';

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
  return isAuthenticated ? <Navigate to="/chat" replace /> : <Landing />;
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
          { path: 'chat/:conversationId?', element: <Chat /> },
          { path: 'documents', element: <Documents /> },
          { path: 'settings', element: <Settings /> },
        ]
      }
    ],
  },
]);
