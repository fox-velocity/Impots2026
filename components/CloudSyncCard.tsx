import React from 'react';
import { User } from 'firebase/auth';
import { Cloud, RefreshCw, LogOut, FileDown, Lock, HelpCircle } from 'lucide-react';

export type SyncStatus = 'idle' | 'syncing' | 'synced' | 'error';

interface CloudSyncCardProps {
  user: User | null;
  authLoading: boolean;
  syncStatus: SyncStatus;
  lastSyncedAt: string | null;
  statusMessage: string | null;
  canDownloadPdf: boolean;
  isFaqOpen: boolean;
  onLogin: () => void;
  onLogout: () => void;
  onSync: () => void;
  onDownloadPdf: () => void;
  onToggleFaq: () => void;
}

export const CloudSyncCard: React.FC<CloudSyncCardProps> = ({
  user,
  authLoading,
  syncStatus,
  lastSyncedAt,
  statusMessage,
  canDownloadPdf,
  isFaqOpen,
  onLogin,
  onLogout,
  onSync,
  onDownloadPdf,
  onToggleFaq,
}) => {
  if (user) {
    const displayName = user.displayName || user.email?.split('@')[0] || 'Utilisateur';
    const initial = (user.displayName || user.email || 'U')[0].toUpperCase();

    return (
      <div className="mt-6 bg-slate-900 text-white rounded-xl p-4 sm:p-5 border border-slate-800 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            {user.photoURL ? (
              <img
                src={user.photoURL}
                alt={displayName}
                referrerPolicy="no-referrer"
                className="w-9 h-9 rounded-full border-2 border-emerald-500 object-cover flex-shrink-0"
              />
            ) : (
              <div className="w-9 h-9 rounded-full border-2 border-sky-400 bg-gradient-to-br from-sky-600 to-blue-600 grid place-items-center text-sm font-extrabold text-white flex-shrink-0">
                {initial}
              </div>
            )}

            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-sm font-extrabold text-white truncate" title={user.email || displayName}>
                  {displayName}
                </span>
                <span className="text-[10px] uppercase tracking-wider font-bold px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                  Synchro Cloud
                </span>
              </div>

              <div className="flex items-center gap-2 mt-1 text-xs">
                {syncStatus === 'syncing' ? (
                  <>
                    <RefreshCw size={12} className="animate-spin text-sky-400" />
                    <span className="text-sky-300 font-semibold">Synchronisation...</span>
                  </>
                ) : syncStatus === 'error' ? (
                  <>
                    <span className="w-2 h-2 rounded-full bg-rose-500 shadow-[0_0_6px_#f43f5e]" />
                    <span className="text-rose-300 font-semibold">Erreur synchro</span>
                  </>
                ) : (
                  <>
                    <span className="w-2 h-2 rounded-full bg-emerald-500 shadow-[0_0_6px_#10b981] animate-pulse" />
                    <span className="text-emerald-300 font-semibold">En direct sur vos appareils</span>
                  </>
                )}
                {lastSyncedAt && (
                  <span className="text-slate-400 hidden sm:inline">• Dernière synchro : {lastSyncedAt}</span>
                )}
              </div>
              {lastSyncedAt && (
                <p className="text-[11px] text-slate-400 mt-0.5 sm:hidden">
                  Dernière synchro : {lastSyncedAt}
                </p>
              )}
              {statusMessage && (
                <p className="text-xs text-slate-300 mt-1">{statusMessage}</p>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 flex-shrink-0">
            <button
              type="button"
              onClick={onDownloadPdf}
              disabled={!canDownloadPdf}
              title="Télécharger le récapitulatif de la simulation en PDF"
              className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold text-emerald-300 bg-emerald-500/15 border border-emerald-500/30 hover:bg-emerald-500/25 hover:border-emerald-400 transition-all disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
            >
              <FileDown size={13} />
              <span>Télécharger en PDF</span>
            </button>

            <button
              type="button"
              onClick={onToggleFaq}
              aria-pressed={isFaqOpen}
              title={isFaqOpen ? 'Revenir au simulateur' : 'Consulter la foire aux questions'}
              className={`inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold border transition-all cursor-pointer ${
                isFaqOpen
                  ? 'text-white bg-indigo-600 border-indigo-500 hover:bg-indigo-500'
                  : 'text-indigo-200 bg-indigo-500/15 border-indigo-400/30 hover:bg-indigo-500/25 hover:border-indigo-400'
              }`}
            >
              <HelpCircle size={13} />
              <span>FAQ</span>
            </button>

            <button
              type="button"
              onClick={onSync}
              disabled={syncStatus === 'syncing'}
              title="Forcer la synchronisation avec le cloud"
              className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold text-sky-300 bg-sky-400/15 border border-sky-400/30 hover:bg-sky-400/25 hover:border-sky-400 transition-all disabled:opacity-60 cursor-pointer"
            >
              <RefreshCw size={13} className={syncStatus === 'syncing' ? 'animate-spin' : ''} />
              <span>{syncStatus === 'syncing' ? 'En cours' : 'Synchroniser'}</span>
            </button>

            <button
              type="button"
              onClick={onLogout}
              disabled={authLoading}
              title="Se déconnecter"
              className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold text-rose-300 bg-rose-500/10 border border-rose-500/25 hover:bg-rose-500/20 hover:border-rose-500 transition-all disabled:opacity-60 cursor-pointer"
            >
              <LogOut size={13} />
              <span>Quitter</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mt-6 bg-slate-900 text-white rounded-xl p-4 sm:p-5 border border-slate-800 shadow-sm">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2.5 flex-wrap">
            <div className="flex items-center gap-1.5">
              <Cloud size={16} className="text-sky-400" />
              <span className="text-xs font-extrabold uppercase tracking-wider text-slate-200">
                Synchro Cloud
              </span>
            </div>
            <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full text-slate-300 bg-white/10 border border-white/10">
              Mode local
            </span>
          </div>
          <p className="text-xs text-slate-400">
            Connectez-vous avec votre compte Google pour sauvegarder et synchroniser votre simulation d&apos;impôt sur tous vos appareils.
          </p>
          {statusMessage && (
            <p className="text-xs text-amber-300">{statusMessage}</p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 flex-shrink-0">
          <button
            type="button"
            disabled
            title="Connectez-vous avec Google pour télécharger le PDF"
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-lg text-xs font-bold text-slate-400 bg-white/5 border border-white/10 opacity-60 cursor-not-allowed flex-shrink-0"
          >
            <Lock size={13} />
            <span>Télécharger en PDF</span>
          </button>

          <button
            type="button"
            onClick={onToggleFaq}
            aria-pressed={isFaqOpen}
            title={isFaqOpen ? 'Revenir au simulateur' : 'Consulter la foire aux questions'}
            className={`inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-lg text-xs font-bold border transition-all flex-shrink-0 cursor-pointer ${
              isFaqOpen
                ? 'text-white bg-indigo-600 border-indigo-500 hover:bg-indigo-500'
                : 'text-indigo-200 bg-indigo-500/15 border-indigo-400/30 hover:bg-indigo-500/25 hover:border-indigo-400'
            }`}
          >
            <HelpCircle size={13} />
            <span>FAQ</span>
          </button>

          <button
            type="button"
            onClick={onLogin}
            disabled={authLoading}
            title="Se connecter avec un compte Google"
            className="cloud-google-login-btn inline-flex items-center justify-center gap-2.5 px-4 py-2.5 rounded-lg text-xs font-bold shadow-md transition-all disabled:opacity-70 flex-shrink-0 cursor-pointer"
          >
            <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
              <path
                fill="#4285F4"
                d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
              />
              <path
                fill="#34A853"
                d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
              />
              <path
                fill="#FBBC05"
                d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
              />
              <path
                fill="#EA4335"
                d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
              />
            </svg>
            <span>{authLoading ? 'Connexion...' : 'Se connecter avec Google'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
