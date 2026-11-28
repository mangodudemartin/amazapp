import { useState } from 'react';
import { authConfigured, signIn, signOut, msal } from '../services/auth';
import { syncPending } from '../services/sync';
export function SettingsPage() {
  const [status, setStatus] = useState('');
  const account = msal?.getActiveAccount() ?? msal?.getAllAccounts()[0];
  return (
    <section>
      <div className="page-head">
        <div>
          <span className="eyebrow">Device and account</span>
          <h1>Settings</h1>
        </div>
      </div>
      <article className="card">
        <h2>Cloud protection</h2>
        <p>
          {account
            ? `Signed in as ${account.username}`
            : authConfigured
              ? 'Not signed in'
              : 'Microsoft Entra is not configured. Local capture remains available.'}
        </p>
        <div className="two">
          {!account ? (
            <button
              onClick={async () => {
                await signIn();
                setStatus('Signed in');
              }}
              disabled={!authConfigured}
            >
              Sign in
            </button>
          ) : (
            <button onClick={() => void signOut()}>Sign out</button>
          )}
          <button className="primary" onClick={async () => setStatus(await syncPending())}>
            Sync now
          </button>
        </div>
        <small>{status}</small>
      </article>
      <article className="card">
        <h2>Documentation only</h2>
        <p>
          This application records timestamps and arithmetic summaries. It does not diagnose,
          recommend treatment, or replace approved equipment and clinical judgment.
        </p>
      </article>
    </section>
  );
}
