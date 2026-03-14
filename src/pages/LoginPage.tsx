import { useMsal, useIsAuthenticated } from '@azure/msal-react';
import { useNavigate } from 'react-router-dom';
import { useEffect } from 'react';
import { loginRequest } from '../auth/msalConfig';

export function LoginPage() {
  const { instance, inProgress } = useMsal();
  const isAuthenticated = useIsAuthenticated();
  const navigate = useNavigate();

  useEffect(() => {
    if (isAuthenticated) {
      navigate('/chat', { replace: true });
    }
  }, [isAuthenticated, navigate]);

  const handleLogin = async () => {
    try {
      await instance.loginPopup(loginRequest);
      navigate('/chat', { replace: true });
    } catch (error) {
      console.error('Login failed:', error);
    }
  };

  if (isAuthenticated) {
    return null;
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-slate-900 text-white px-4">
      <div className="max-w-md w-full text-center space-y-8">
        <h1 className="text-3xl font-semibold tracking-tight">
          Copilot Chat
        </h1>
        <p className="text-slate-400">
          Sign in with your Microsoft account to start chatting with the Copilot agent.
        </p>
        <button
          type="button"
          onClick={handleLogin}
          disabled={inProgress === 'login'}
          className="w-full py-3 px-6 rounded-lg bg-blue-600 hover:bg-blue-500 disabled:opacity-50 disabled:cursor-not-allowed font-medium transition-colors"
        >
          {inProgress === 'login' ? 'Signing in…' : 'Sign in with Microsoft'}
        </button>
      </div>
    </div>
  );
}
