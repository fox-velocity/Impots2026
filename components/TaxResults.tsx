import React from 'react';
import { SimulationResult, TaxInputs } from '../types.ts';
import { AlertTriangle, Calculator, CheckCircle2 } from 'lucide-react';

interface TaxResultsProps {
  results: SimulationResult;
  inputs: TaxInputs;
}

const formatCurrency = (val: number) => new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 }).format(val);
const formatPercent = (val: number) => new Intl.NumberFormat('fr-FR', { style: 'percent', minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(val);

export const TaxResults: React.FC<TaxResultsProps> = ({ results, inputs }) => {
  return (
    <div className="space-y-8">
      
      {/* Alert Plafonnement */}
      {results.pfqf.isCapped && (
          <div className="bg-amber-50 border-l-4 border-amber-500 p-4 rounded-r-xl flex items-start space-x-3 shadow-sm animate-in fade-in slide-in-from-top-2">
            <AlertTriangle className="text-amber-600 flex-shrink-0 mt-0.5" size={20} />
            <div>
                <p className="font-bold text-amber-900 text-sm">Plafonnement du quotient familial appliqué</p>
                <p className="text-amber-700 text-xs mt-1">
                    L'avantage fiscal de vos parts supplémentaires est limité à {formatCurrency(results.pfqf.cap)}
                    {results.pfqf.rcvReduction > 0 ? ` (dont ${formatCurrency(results.pfqf.rcvReduction)} de réduction complémentaire)` : ''}.
                    {' '}Votre impôt brut est ainsi de {formatCurrency(results.decote.taxBeforeDecote)} au lieu de {formatCurrency(Math.max(0, results.pfqf.taxBase - results.pfqf.advantage))}.
                </p>
            </div>
          </div>
      )}

      {/* KPI Cards */}
      <section>
         <div className="flex items-center justify-between mb-4">
            <h2 className="text-2xl font-bold text-slate-800">Résultat de la simulation</h2>
         </div>
         
         <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
             <ResultCard label="Revenu fiscal de référence" value={formatCurrency(results.rfr)} />
             <ResultCard label="Nombre de Parts" value={results.parts.toString().replace('.', ',')} />
             <ResultCard label="Taux marginal (TMI)" value={formatPercent(results.tmi)} color="text-red-600" />
             <ResultCard label={results.cehr > 0 ? "Impôt net (hors CEHR)" : "Impôt net"} value={formatCurrency(results.finalTax)} highlight color="text-indigo-900" />
             <ResultCard label="Décote appliquée" value={formatCurrency(results.decote.amount)} />
             <ResultCard label="Total à payer" value={formatCurrency(results.totalTax)} highlight />
         </div>
      </section>

      {/* Prélèvement à la Source */}
      <section className="bg-indigo-50 border border-indigo-100 rounded-2xl p-6 shadow-sm">
        <div className="flex items-center justify-between mb-6">
            <div>
                <h3 className="text-xl font-bold text-indigo-900">Prélèvement à la source</h3>
                <p className="text-sm text-indigo-600">À compter de septembre 2025</p>
            </div>
            <div className="bg-white p-2 rounded-lg shadow-sm">
                <CheckCircle2 className="text-emerald-500" size={24} />
            </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <PasCard 
                label="Taux Déclarant 1" 
                value={formatPercent(results.pas.tauxD1/100)} 
                sub={formatCurrency(inputs.salary1)}
            />
            <PasCard 
                label="Taux Déclarant 2" 
                value={formatPercent(results.pas.tauxD2/100)} 
                sub={formatCurrency(inputs.salary2)}
            />
            <PasCard 
                label="Taux du Foyer" 
                value={formatPercent(results.pas.tauxFoyer/100)} 
                isMain 
                sub="Taux moyen"
            />
        </div>
      </section>

      {/* Détail Technique */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-sm">
        <div className="bg-slate-50 px-6 py-4 border-b border-slate-200 flex items-center space-x-2">
            <Calculator size={20} className="text-slate-500" />
            <h3 className="font-bold text-slate-800">Détail des calculs</h3>
        </div>
        <div className="p-6 space-y-4 text-sm">
            <div className="flex justify-between items-center py-2 border-b border-slate-100">
                <span className="text-slate-600">Revenu Net Imposable</span>
                <span className="font-semibold">{formatCurrency(results.rni)}</span>
            </div>
            <div className="flex justify-between items-center py-2 border-b border-slate-100">
                <span className="text-slate-600">Impôt Brut (Droits simples)</span>
                <span className="font-semibold">{formatCurrency(results.pfqf.rcvReduction > 0 ? results.pfqf.taxBeforeRCV : results.decote.taxBeforeDecote)}</span>
            </div>
            {results.pfqf.rcvReduction > 0 && (
              <div className="flex justify-between items-center py-2 border-b border-slate-100 text-emerald-700">
                  <span>Réduction complémentaire (invalidité / combattant / veuve de guerre)</span>
                  <span className="font-semibold">- {formatCurrency(results.pfqf.rcvReduction)}</span>
              </div>
            )}
            <div className="flex justify-between items-center py-2 text-indigo-700 font-bold bg-indigo-50/50 px-3 rounded-lg">
                <span>Impôt net après décote</span>
                <span>{formatCurrency(results.finalTax)}</span>
            </div>
            {results.cehr > 0 && (
              <>
                <div className="flex justify-between items-center py-2 text-red-700 font-semibold bg-red-50 border border-red-100 px-3 rounded-lg">
                    <span>+ Contribution Exceptionnelle Hauts Revenus (CEHR)</span>
                    <span>+ {formatCurrency(results.cehr)}</span>
                </div>
                <div className="flex justify-between items-center py-2.5 text-slate-900 font-black border-t border-slate-200 px-3">
                    <span>Total à payer (IR + CEHR)</span>
                    <span>{formatCurrency(results.totalTax)}</span>
                </div>
              </>
            )}
        </div>
      </section>
    </div>
  );
};

const ResultCard: React.FC<{ label: string; value: string; highlight?: boolean; color?: string }> = ({ label, value, highlight, color = 'text-slate-900' }) => (
    <div className={`p-4 rounded-xl border flex flex-col justify-between h-full ${highlight ? 'bg-white border-indigo-200 shadow-md ring-1 ring-indigo-50' : 'bg-slate-50/50 border-slate-200'}`}>
        <p className="text-[10px] text-slate-500 font-bold uppercase tracking-wider mb-2">{label}</p>
        <p className={`text-2xl font-black ${color}`}>{value}</p>
    </div>
);

const PasCard: React.FC<{ label: string; value: string; sub: string; isMain?: boolean }> = ({ label, value, sub, isMain }) => (
    <div className={`p-5 rounded-2xl transition-all ${isMain ? 'bg-indigo-600 text-white shadow-lg scale-105' : 'bg-white border border-indigo-100 text-indigo-900'}`}>
        <p className={`text-xs font-bold mb-1 ${isMain ? 'text-indigo-100' : 'text-indigo-400'}`}>{label}</p>
        <p className="text-3xl font-black mb-1">{value}</p>
        <p className={`text-[10px] ${isMain ? 'text-indigo-200' : 'text-slate-400'}`}>{sub}</p>
    </div>
);