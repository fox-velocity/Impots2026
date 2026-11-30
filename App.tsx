import React, { useState, useEffect, useRef } from 'react';
import { User } from 'firebase/auth';
import { TaxForm } from './components/TaxForm.tsx';
import { TaxResults } from './components/TaxResults.tsx';
import { TaxChart } from './components/TaxChart.tsx';
import { Banner } from './components/Banner.tsx';
import { CloudSyncCard, SyncStatus } from './components/CloudSyncCard.tsx';
import { FaqPage } from './components/FaqPage.tsx';
import { DEFAULT_VALUES, runSimulation } from './utils/taxEngine.ts';
import {
  subscribeToAuth,
  signInWithGoogle,
  logoutGoogle,
  upsertUserProfile,
  saveTaxSimulation,
  subscribeToTaxSimulation,
  sanitizeTaxInputs,
} from './utils/firebase.ts';
import { exportSimulationPdf } from './utils/pdfExport.ts';
import { TaxInputs, SimulationResult } from './types.ts';
import { FileText, Calculator, AlertTriangle } from 'lucide-react';

type ActivePage = 'simulator' | 'faq';

function getInitialPage(): ActivePage {
  return window.location.hash === '#faq' ? 'faq' : 'simulator';
}

const LOCAL_STORAGE_KEY = 'impots2026-simulation-inputs';

function loadLocalInputs(): TaxInputs {
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (raw) {
      return sanitizeTaxInputs(JSON.parse(raw) as Partial<TaxInputs>);
    }
  } catch {
    // Ignore malformed localStorage data
  }
  return DEFAULT_VALUES;
}

const App: React.FC = () => {
  const [activePage, setActivePage] = useState<ActivePage>(getInitialPage);
  const [inputs, setInputs] = useState<TaxInputs>(loadLocalInputs);
  const [results, setResults] = useState<SimulationResult | null>(null);

  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState<boolean>(false);
  const [syncStatus, setSyncStatus] = useState<SyncStatus>('idle');
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  useEffect(() => {
    const handleHashChange = () => {
      setActivePage(window.location.hash === '#faq' ? 'faq' : 'simulator');
    };
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  const navigateTo = (page: ActivePage) => {
    setActivePage(page);
    const targetHash = page === 'faq' ? '#faq' : '';
    if (page === 'faq') {
      window.location.hash = '#faq';
    } else if (window.location.hash) {
      window.history.replaceState(null, '', window.location.pathname + window.location.search + targetHash);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const inputsRef = useRef<TaxInputs>(inputs);
  const cloudCreatedAtRef = useRef<string | undefined>(undefined);
  const skipNextCloudSaveRef = useRef<boolean>(false);
  const hasLoadedInitialCloudRef = useRef<boolean>(false);

  useEffect(() => {
    inputsRef.current = inputs;
    const res = runSimulation(inputs);
    setResults(res);
    try {
      localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(inputs));
    } catch {
      // Ignore storage quota errors
    }
  }, [inputs]);

  useEffect(() => {
    const unsubscribe = subscribeToAuth((currentUser) => {
      setUser(currentUser);
      if (!currentUser) {
        cloudCreatedAtRef.current = undefined;
        hasLoadedInitialCloudRef.current = false;
        setSyncStatus('idle');
      }
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (!user) return;

    hasLoadedInitialCloudRef.current = false;
    setSyncStatus('syncing');
    setStatusMessage(null);

    void upsertUserProfile(user).catch(() => {
      // Handled via sync status if writes fail
    });

    const unsubscribeSim = subscribeToTaxSimulation(
      user.uid,
      (cloudData) => {
        hasLoadedInitialCloudRef.current = true;
        if (cloudData) {
          cloudCreatedAtRef.current = cloudData.createdAt;
          const sanitizedCloud = sanitizeTaxInputs(cloudData.inputs);
          const sanitizedLocal = sanitizeTaxInputs(inputsRef.current);
          if (JSON.stringify(sanitizedCloud) !== JSON.stringify(sanitizedLocal)) {
            skipNextCloudSaveRef.current = true;
            setInputs(sanitizedCloud);
          }
          setSyncStatus('synced');
          setLastSyncedAt(new Date().toLocaleTimeString('fr-FR'));
        } else {
          void saveTaxSimulation(user.uid, inputsRef.current)
            .then((res) => {
              cloudCreatedAtRef.current = res.createdAt;
              setSyncStatus('synced');
              setLastSyncedAt(new Date().toLocaleTimeString('fr-FR'));
            })
            .catch(() => {
              setSyncStatus('error');
              setStatusMessage('Impossible de sauvegarder la simulation sur le cloud.');
            });
        }
      },
      () => {
        setSyncStatus('error');
        setStatusMessage('Erreur de synchronisation avec le cloud.');
      }
    );

    return () => {
      unsubscribeSim();
    };
  }, [user]);

  useEffect(() => {
    if (!user || !hasLoadedInitialCloudRef.current) return;
    if (skipNextCloudSaveRef.current) {
      skipNextCloudSaveRef.current = false;
      return;
    }

    setSyncStatus('syncing');
    const timer = window.setTimeout(() => {
      void saveTaxSimulation(user.uid, inputs, cloudCreatedAtRef.current)
        .then((res) => {
          cloudCreatedAtRef.current = res.createdAt;
          setSyncStatus('synced');
          setLastSyncedAt(new Date().toLocaleTimeString('fr-FR'));
          setStatusMessage(null);
        })
        .catch(() => {
          setSyncStatus('error');
          setStatusMessage('Échec de la sauvegarde cloud.');
        });
    }, 500);

    return () => window.clearTimeout(timer);
  }, [inputs, user]);

  const handleGoogleLogin = async () => {
    setAuthLoading(true);
    setStatusMessage(null);
    try {
      await signInWithGoogle();
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code;
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        setStatusMessage('Connexion annulée.');
      } else if (code === 'auth/unauthorized-domain') {
        setStatusMessage('Domaine non autorisé dans la configuration Firebase.');
      } else {
        setStatusMessage('Impossible de se connecter avec Google.');
      }
    } finally {
      setAuthLoading(false);
    }
  };

  const handleGoogleLogout = async () => {
    setAuthLoading(true);
    try {
      await logoutGoogle();
      cloudCreatedAtRef.current = undefined;
      hasLoadedInitialCloudRef.current = false;
      setSyncStatus('idle');
      setLastSyncedAt(null);
      setStatusMessage('Déconnexion réussie. Vos données restent conservées sur cet appareil.');
    } catch {
      setStatusMessage('Erreur lors de la déconnexion.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleForceSync = async () => {
    if (!user) return;
    setSyncStatus('syncing');
    setStatusMessage(null);
    try {
      const res = await saveTaxSimulation(user.uid, inputs, cloudCreatedAtRef.current);
      cloudCreatedAtRef.current = res.createdAt;
      setSyncStatus('synced');
      setLastSyncedAt(new Date().toLocaleTimeString('fr-FR'));
    } catch {
      setSyncStatus('error');
      setStatusMessage('Échec de la synchronisation manuelle.');
    }
  };

  const handleInputChange = (field: keyof TaxInputs, value: any) => {
    setInputs(prev => {
      const newInputs = { ...prev, [field]: value };
      if (field === 'situation') {
        if (value !== 'Couple') {
          newInputs.salary2 = 0;
          newInputs.realExpenses2 = 0;
          newInputs.per2 = 0;
          newInputs.perCeiling2 = 0;
        } else {
          newInputs.raisedChildFiveYears = false;
        }
        if (value !== 'Célibataire') {
          newInputs.isIsolatedParent = false;
        }
      }
      if (field === 'children') {
        const count = Math.max(0, Math.floor(Number(value) || 0));
        newInputs.children = count;
        newInputs.sharedCustodyChildren = Math.min(newInputs.sharedCustodyChildren, count);
        if (count === 0) newInputs.isIsolatedParent = false;
        if (count > 0) newInputs.raisedChildFiveYears = false;
      }
      if (field === 'sharedCustodyChildren') {
        newInputs.sharedCustodyChildren = Math.min(
          newInputs.children,
          Math.max(0, Math.floor(Number(value) || 0))
        );
      }
      return newInputs;
    });
  };

  const handleReset = () => {
    setInputs({ ...DEFAULT_VALUES });
  };

  const handleDownloadPdf = () => {
    if (!user || !results) return;
    const userName = user.displayName || user.email?.split('@')[0] || 'Utilisateur';
    exportSimulationPdf(inputs, results, {
      userName,
      userEmail: user.email,
      simulatedAt: new Date(),
    });
  };

  return (
    <div className="min-h-screen font-sans pt-16 md:pt-24">
      <Banner />
      <div className="max-w-7xl mx-auto px-4 py-8">
        {activePage === 'faq' ? (
          <FaqPage onBackToSimulator={() => navigateTo('simulator')} />
        ) : (
          <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
            <div className="bg-white border-b border-slate-200 px-6 py-6 md:px-8">
              <div className="flex items-center space-x-3 mb-2">
                  <div className="p-2 bg-indigo-600 rounded-lg text-white">
                      <Calculator size={24} />
                  </div>
                  <h2 className="text-2xl font-extrabold text-slate-900">Simulateur Impôt 2026</h2>
              </div>
              <p className="text-slate-500 max-w-2xl">
                  Simulateur pour particulier de calcul de l'impôt 2027 sur les revenus 2026 et optimisation PER.
              </p>
            </div>

            <div className="p-4 md:p-8">
              <div className="grid grid-cols-1 xl:grid-cols-12 gap-8 items-start">
                  <div className="xl:col-span-5 space-y-6">
                     <TaxForm 
                       inputs={inputs} 
                       onChange={handleInputChange} 
                       onReset={handleReset} 
                     />
                     {results && (
                       <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
                          <div className="flex items-center space-x-2 mb-4 text-slate-800">
                              <FileText size={20} />
                              <h3 className="font-bold">Détails du Calcul</h3>
                          </div>
                          <ul className="space-y-2 text-xs font-mono text-slate-600 bg-slate-50 p-4 rounded-lg overflow-y-auto max-h-64">
                              {results.details.map((line, idx) => (
                                  <li key={idx} className="border-b border-slate-200 pb-1 last:border-0">{line}</li>
                              ))}
                          </ul>
                       </div>
                     )}
                  </div>

                  <div className="xl:col-span-7 space-y-6">
                      {results && (
                          <>
                              <TaxResults results={results} inputs={inputs} />
                              <TaxChart 
                                  bracketData={results.bracketData} 
                                  qf={results.qf} 
                                  parts={results.parts}
                                  perSimulation={results.perSimulation}
                              />
                          </>
                      )}
                  </div>
              </div>
            </div>
          </div>
        )}

        <CloudSyncCard
          user={user}
          authLoading={authLoading}
          syncStatus={syncStatus}
          lastSyncedAt={lastSyncedAt}
          statusMessage={statusMessage}
          canDownloadPdf={Boolean(user && results)}
          isFaqOpen={activePage === 'faq'}
          onLogin={() => { void handleGoogleLogin(); }}
          onLogout={() => { void handleGoogleLogout(); }}
          onSync={() => { void handleForceSync(); }}
          onDownloadPdf={handleDownloadPdf}
          onToggleFaq={() => navigateTo(activePage === 'faq' ? 'simulator' : 'faq')}
        />

        <footer className="mt-6 bg-amber-50 border border-amber-200 border-l-4 border-l-amber-500 rounded-xl px-5 py-4 flex items-start space-x-3 shadow-sm">
          <AlertTriangle className="text-amber-600 flex-shrink-0 mt-0.5" size={18} />
          <p className="text-xs sm:text-sm text-amber-900 leading-relaxed">
            <strong>Avertissement :</strong> cette simulation est fournie à titre indicatif.
            Elle ne constitue en aucun cas un document officiel et ne saurait engager
            l&apos;administration fiscale ou toute structure sur le montant définitif de
            l&apos;impôt à acquitter. Les résultats peuvent évoluer en cas de modification
            de la loi de finances (barèmes, taux, seuils, abattements). Seule la
            déclaration sur{' '}
            <a
              href="https://www.impots.gouv.fr"
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold underline hover:text-amber-700 transition-colors"
            >
              www.impots.gouv.fr
            </a>{' '}
            fait foi.
          </p>
        </footer>
      </div>
    </div>
  );
};

export default App;