import { useIsAuthenticated, useMsal } from '@azure/msal-react';
import { Navigate } from 'react-router-dom';
import { Header } from '../components/Header';
import { ChatWindow } from '../components/ChatWindow';

export function ChatPage() {
  const isAuthenticated = useIsAuthenticated();
  const { accounts } = useMsal();

  if (!isAuthenticated || accounts.length === 0) {
    return <Navigate to="/" replace />;
  }

  const account = accounts[0];
  const userName = account.name ?? account.username ?? 'User';
  const userEmail = account.username ?? '';
  const tenantId = account.tenantId ?? '';

  return (
    <div className="h-screen flex flex-col bg-slate-950">
      <Header userName={userName} userEmail={userEmail} tenantId={tenantId} />
      <div className="flex-1 flex flex-col min-h-0">
        <ChatWindow userId={userEmail} username={userName} />
      </div>
    </div>
  );
}
