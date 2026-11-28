import React from 'react';
import { TaxInputs } from '../types.ts';
import { Users, Euro, RotateCcw } from 'lucide-react';

interface TaxFormProps {
  inputs: TaxInputs;
  onChange: (field: keyof TaxInputs, value: any) => void;
  onReset: () => void;
}

export const TaxForm: React.FC<TaxFormProps> = ({ inputs, onChange, onReset }) => {
  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value, type } = e.target;
    let val: any = value;
    if (type === 'checkbox') {
      val = (e.target as HTMLInputElement).checked;
    } else if (type === 'number' || name === 'specialHalfParts') {
      val = parseFloat(value) || 0;
    }
    onChange(name as keyof TaxInputs, val);
  };

  const isCouple = inputs.situation === 'Couple';

  return (
    <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 sm:p-8 space-y-8">
      
      {/* 1. Situation */}
      <section>
        <div className="flex items-center space-x-2 mb-4">
          <div className="p-2 bg-indigo-100 rounded-lg text-indigo-600">
            <Users size={20} />
          </div>
          <h2 className="text-xl font-bold text-slate-800">Situation de Famille</h2>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-1">
            <label htmlFor="situation" className="block text-sm font-semibold text-slate-700">Statut</label>
            <select 
              id="situation" 
              name="situation"
              value={inputs.situation}
              onChange={handleChange}
              className="w-full p-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 bg-white"
            >
              <option value="Couple">Couple (Marié / PACSé)</option>
              <option value="Célibataire">Célibataire / Divorcé</option>
              <option value="Veuf">Veuf ou Veuve</option>
            </select>
          </div>
          <div className="space-y-1">
            <label htmlFor="children" className="block text-sm font-semibold text-slate-700">Enfants à charge</label>
            <input 
              type="number" 
              id="children" 
              name="children"
              min="0"
              value={inputs.children}
              onChange={handleChange}
              className="w-full p-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
            />
          </div>
        </div>

        <div className="mt-5 space-y-4">
          {inputs.children > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-start bg-slate-50 p-4 rounded-lg border border-slate-200">
              <div className="space-y-1">
                <label htmlFor="sharedCustodyChildren" className="block text-sm font-semibold text-slate-700">
                  Dont enfants en garde alternée
                </label>
                <input
                  type="number"
                  id="sharedCustodyChildren"
                  name="sharedCustodyChildren"
                  min="0"
                  max={inputs.children}
                  value={inputs.sharedCustodyChildren}
                  onChange={handleChange}
                  className="w-full p-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 bg-white"
                />
                <p className="text-[11px] text-slate-500">
                  0,25 part (1er et 2e enfant) puis 0,5 part (à partir du 3e).
                </p>
              </div>

              {inputs.situation === 'Célibataire' && (
                <label className="flex items-start space-x-3 p-3 bg-white rounded-lg border border-slate-200 cursor-pointer hover:border-indigo-300 transition">
                  <input
                    type="checkbox"
                    name="isIsolatedParent"
                    checked={inputs.isIsolatedParent}
                    onChange={handleChange}
                    className="mt-1 h-4 w-4 text-indigo-600 border-slate-300 rounded focus:ring-indigo-500"
                  />
                  <div>
                    <span className="block text-sm font-semibold text-slate-800">Parent isolé (Case T)</span>
                    <span className="block text-[11px] text-slate-500">
                      Plafond porté à 4 262 € pour le 1er enfant (ou 2 131 € par demi-part en garde alternée pour chacun des 2 premiers enfants).
                    </span>
                  </div>
                </label>
              )}
            </div>
          )}

          {inputs.situation !== 'Couple' && inputs.children === 0 && (
            <label className="flex items-start space-x-3 p-4 bg-slate-50 rounded-lg border border-slate-200 cursor-pointer hover:border-indigo-300 transition">
              <input
                type="checkbox"
                name="raisedChildFiveYears"
                checked={inputs.raisedChildFiveYears}
                onChange={handleChange}
                className="mt-1 h-4 w-4 text-indigo-600 border-slate-300 rounded focus:ring-indigo-500"
              />
              <div>
                <span className="block text-sm font-semibold text-slate-800">
                  Parent seul ayant élevé un enfant pendant au moins 5 ans (Case L)
                </span>
                <span className="block text-[11px] text-slate-500">
                  Demi-part supplémentaire (+0,5 part) plafonnée à 1 079 € (sans personne à charge aujourd'hui).
                </span>
              </div>
            </label>
          )}

          <div className="space-y-1 bg-slate-50 p-4 rounded-lg border border-slate-200">
            <label htmlFor="specialHalfParts" className="block text-sm font-semibold text-slate-700">
              Invalidité / Anciens combattants / Veuves de guerre
            </label>
            <select
              id="specialHalfParts"
              name="specialHalfParts"
              value={inputs.specialHalfParts}
              onChange={handleChange}
              className="w-full p-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 bg-white text-sm"
            >
              <option value={0}>Aucune demi-part supplémentaire</option>
              <option value={1}>1 demi-part (+0,5 part) — réduction complémentaire jusqu'à 1 801 € (3 608 € max)</option>
              <option value={2}>2 demi-parts (+1 part) — réduction complémentaire jusqu'à 3 602 € (7 216 € max)</option>
              <option value={3}>3 demi-parts (+1,5 part) — réduction complémentaire jusqu'à 5 403 € (10 824 € max)</option>
            </select>
          </div>
        </div>
      </section>

      {/* 2. Revenus */}
      <section>
        <div className="flex items-center space-x-2 mb-4">
          <div className="p-2 bg-blue-100 rounded-lg text-blue-600">
            <Euro size={20} />
          </div>
          <h2 className="text-xl font-bold text-slate-800">Revenus et Charges</h2>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Déclarant 1 */}
          <div className="bg-blue-50/50 p-5 rounded-xl border border-blue-100">
            <h3 className="text-lg font-semibold text-blue-800 mb-4">Déclarant 1 (D1)</h3>
            <div className="space-y-4">
              <div className="space-y-1">
                <label htmlFor="salary1" className="block text-sm text-slate-700">Salaire Net Imposable <span className="text-xs font-bold text-blue-600">(1AJ)</span></label>
                <input type="number" name="salary1" id="salary1" value={inputs.salary1} onChange={handleChange} className="w-full p-3 border border-slate-300 rounded-lg focus:ring-blue-500 focus:border-blue-500" />
              </div>
              <div className="space-y-1">
                <label htmlFor="realExpenses1" className="block text-sm text-slate-700">Frais Réels <span className="text-xs font-bold text-blue-600">(1AK)</span></label>
                <input type="number" name="realExpenses1" id="realExpenses1" value={inputs.realExpenses1} onChange={handleChange} className="w-full p-3 border border-slate-300 rounded-lg focus:ring-blue-500 focus:border-blue-500" />
                <p className="text-[11px] text-slate-500">Si 0 € : déduction forfaitaire de 10 % (509 € à 14 555 €)</p>
              </div>
              <div className="pt-2 border-t border-blue-100 space-y-4">
                <div className="space-y-1">
                   <label htmlFor="per1" className="block text-sm text-slate-700">Versement PER <span className="text-xs font-bold text-blue-600">(6NS)</span></label>
                   <input type="number" name="per1" id="per1" value={inputs.per1} onChange={handleChange} className="w-full p-3 border border-blue-500 rounded-lg focus:ring-blue-500 focus:border-blue-500" />
                </div>
                <div className="space-y-1">
                   <label htmlFor="perCeiling1" className="block text-sm text-slate-700">Plafond de déduction PER</label>
                   <input type="number" name="perCeiling1" id="perCeiling1" value={inputs.perCeiling1} onChange={handleChange} className="w-full p-3 border border-yellow-300 bg-yellow-50 rounded-lg focus:ring-yellow-500" />
                </div>
              </div>
            </div>
          </div>

          {/* Déclarant 2 */}
          <div className={`bg-blue-50/50 p-5 rounded-xl border border-blue-100 transition-opacity duration-200 ${!isCouple ? 'opacity-50 pointer-events-none grayscale' : ''}`}>
            <h3 className="text-lg font-semibold text-blue-800 mb-4">Déclarant 2 (D2)</h3>
            <div className="space-y-4">
              <div className="space-y-1">
                <label htmlFor="salary2" className="block text-sm text-slate-700">Salaire Net Imposable <span className="text-xs font-bold text-blue-600">(1BJ)</span></label>
                <input type="number" name="salary2" id="salary2" value={inputs.salary2} onChange={handleChange} disabled={!isCouple} className="w-full p-3 border border-slate-300 rounded-lg focus:ring-blue-500 focus:border-blue-500" />
              </div>
              <div className="space-y-1">
                <label htmlFor="realExpenses2" className="block text-sm text-slate-700">Frais Réels <span className="text-xs font-bold text-blue-600">(1BK)</span></label>
                <input type="number" name="realExpenses2" id="realExpenses2" value={inputs.realExpenses2} onChange={handleChange} disabled={!isCouple} className="w-full p-3 border border-slate-300 rounded-lg focus:ring-blue-500 focus:border-blue-500" />
                <p className="text-[11px] text-slate-500">Si 0 € : déduction forfaitaire de 10 % (509 € à 14 555 €)</p>
              </div>
              <div className="pt-2 border-t border-blue-100 space-y-4">
                <div className="space-y-1">
                   <label htmlFor="per2" className="block text-sm text-slate-700">Versement PER <span className="text-xs font-bold text-blue-600">(6NT)</span></label>
                   <input type="number" name="per2" id="per2" value={inputs.per2} onChange={handleChange} disabled={!isCouple} className="w-full p-3 border border-blue-500 rounded-lg focus:ring-blue-500 focus:border-blue-500" />
                </div>
                <div className="space-y-1">
                   <label htmlFor="perCeiling2" className="block text-sm text-slate-700">Plafond de déduction PER</label>
                   <input type="number" name="perCeiling2" id="perCeiling2" value={inputs.perCeiling2} onChange={handleChange} disabled={!isCouple} className="w-full p-3 border border-yellow-300 bg-yellow-50 rounded-lg focus:ring-yellow-500" />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Charges Communes & Reductions */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-6">
            <div className="space-y-1">
                <label htmlFor="commonCharges" className="block text-sm font-semibold text-slate-700">Autres charges déductibles</label>
                <input type="number" name="commonCharges" id="commonCharges" value={inputs.commonCharges} onChange={handleChange} className="w-full p-3 border border-slate-300 rounded-lg focus:ring-indigo-500" />
            </div>
            <div className="space-y-1">
                <label htmlFor="reduction" className="block text-sm font-semibold text-emerald-700">Réductions / Crédits d'Impôt</label>
                <input type="number" name="reduction" id="reduction" value={inputs.reduction} onChange={handleChange} className="w-full p-3 border border-emerald-300 rounded-lg focus:ring-emerald-500 bg-emerald-50/30" />
            </div>
        </div>
      </section>

      {/* Footer Actions */}
      <div className="pt-4 border-t border-slate-100">
        <button 
          onClick={onReset}
          className="w-full sm:w-auto flex items-center justify-center space-x-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold py-3 px-6 rounded-lg transition duration-150 ease-in-out"
        >
          <RotateCcw size={18} />
          <span>Réinitialisation</span>
        </button>
      </div>
    </div>
  );
};