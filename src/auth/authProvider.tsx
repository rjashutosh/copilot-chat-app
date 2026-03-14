import { MsalProvider } from '@azure/msal-react';
import { type FC, type ReactNode } from 'react';
import { PublicClientApplication } from '@azure/msal-browser';
import { msalConfig } from './msalConfig';

const msalInstance = new PublicClientApplication(msalConfig);

export const AuthProvider: FC<{ children: ReactNode }> = ({ children }) => {
  return <MsalProvider instance={msalInstance}>{children}</MsalProvider>;
};
