import { useMsal } from '@azure/msal-react';
import { useNavigate } from 'react-router-dom';

type HeaderProps = {
  userName: string;
  userEmail: string;
  tenantId: string;
};

export function Header({ userName, userEmail, tenantId }: HeaderProps) {
  const { instance } = useMsal();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await instance.logoutPopup();
    navigate('/', { replace: true });
  };

  return (
    <header className="flex-shrink-0 flex items-center justify-between px-4 py-3 bg-slate-800 border-b border-slate-700">
      <div className="flex items-center gap-4">
        <h1 className="text-lg font-semibold text-white">Copilot Chat</h1>
        <div className="text-sm text-slate-400 truncate max-w-[200px] md:max-w-xs" title={userEmail}>
          {userName}
        </div>
      </div>
      <div className="flex items-center gap-2 text-xs text-slate-500">
        <span title={`Tenant: ${tenantId}`}>Tenant: {tenantId.slice(0, 8)}…</span>
        <button
          type="button"
          onClick={handleLogout}
          className="px-3 py-1.5 rounded bg-slate-700 text-slate-300 hover:bg-slate-600 hover:text-white transition-colors"
        >
          Sign out
        </button>
      </div>
    </header>
  );
}
