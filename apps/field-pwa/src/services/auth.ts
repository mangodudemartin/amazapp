import { PublicClientApplication, InteractionRequiredAuthError } from '@azure/msal-browser';
const clientId = import.meta.env.VITE_ENTRA_CLIENT_ID as string | undefined;
const authority = import.meta.env.VITE_ENTRA_AUTHORITY as string | undefined;
const scope = import.meta.env.VITE_API_SCOPE as string | undefined;
export const authConfigured = Boolean(clientId && authority && scope);
export const msal = authConfigured
  ? new PublicClientApplication({
      auth: { clientId: clientId!, authority: authority!, redirectUri: location.origin },
      cache: { cacheLocation: 'memoryStorage' },
    })
  : null;
export async function initializeAuth() {
  if (!msal) return;
  await msal.initialize();
  await msal.handleRedirectPromise();
}
export async function signIn() {
  if (!msal) throw new Error('Microsoft Entra is not configured');
  const result = await msal.loginPopup({ scopes: [scope!], redirectUri: location.origin });
  msal.setActiveAccount(result.account);
  return result.account;
}
export async function accessToken() {
  if (!msal) return null;
  const account = msal.getActiveAccount() ?? msal.getAllAccounts()[0];
  if (!account) return null;
  try {
    return (await msal.acquireTokenSilent({ scopes: [scope!], account })).accessToken;
  } catch (error) {
    if (error instanceof InteractionRequiredAuthError) return null;
    throw error;
  }
}
export function signOut() {
  return msal?.logoutPopup({ postLogoutRedirectUri: location.origin });
}
