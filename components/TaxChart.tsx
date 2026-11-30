import React, { useEffect, useRef } from 'react';
import { TaxBracketData } from '../types.ts';
import Chart from 'chart.js/auto';
import { Lightbulb } from 'lucide-react';

interface TaxChartProps {
  bracketData: TaxBracketData[];
  qf: number;
  parts: number;
  perSimulation: {
    investAmount: number;
    savingAmount: number;
    message: string;
  };
}

export const TaxChart: React.FC<TaxChartProps> = ({ bracketData, qf, parts, perSimulation }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const chartInstanceRef = useRef<Chart | null>(null);

  useEffect(() => {
    if (!canvasRef.current) return;
    if (chartInstanceRef.current) {
      chartInstanceRef.current.destroy();
    }

    const ctx = canvasRef.current.getContext('2d');
    if (!ctx) return;

    const sortedData = [...bracketData].sort((a, b) => a.rate - b.rate);
    const totalRNI = qf * parts;
    const totalBracketSum = sortedData.reduce((sum, item) => sum + item.amount, 0);
    const scaleParts = totalBracketSum > 0 && totalRNI > 0 ? totalRNI / totalBracketSum : parts;

    const datasets = sortedData
      .filter(item => item.amount * scaleParts > 0)
      .map(item => ({
        label: `Tranche ${item.label}`,
        data: [item.amount * scaleParts],
        backgroundColor: item.color,
        stack: 'stack1',
        borderWidth: 1,
        borderColor: '#ffffff',
      }));

    if (datasets.length === 0) {
      datasets.push({
        label: 'Non Imposable (0%)',
        data: [totalRNI > 0 ? totalRNI : 1000],
        backgroundColor: '#e5e7eb',
        stack: 'stack1',
        borderWidth: 1,
        borderColor: '#ffffff',
      });
    }

    chartInstanceRef.current = new Chart(ctx, {
      type: 'bar',
      data: {
        labels: ['Revenu Net Imposable'],
        datasets,
      },
      options: {
        indexAxis: 'y',
        responsive: true,
        maintainAspectRatio: false,
        animation: {
          duration: 400,
        },
        plugins: {
          legend: { display: false },
          tooltip: {
            callbacks: {
              label: (context: any) => {
                const label = context.dataset.label ? `${context.dataset.label}: ` : '';
                const formatted = new Intl.NumberFormat('fr-FR', {
                  style: 'currency',
                  currency: 'EUR',
                  maximumFractionDigits: 0,
                }).format(context.parsed.x);
                return `${label}${formatted}`;
              },
            },
          },
        },
        scales: {
          x: {
            stacked: true,
            max: totalRNI > 0 ? totalRNI * 1.1 : 10000,
            grid: { display: false },
          },
          y: {
            stacked: true,
            grid: { display: false },
          },
        },
      },
    });

    return () => {
      if (chartInstanceRef.current) {
        chartInstanceRef.current.destroy();
      }
    };
  }, [bracketData, qf, parts]);

  const currentTmi = bracketData.length > 0 ? Math.max(...bracketData.map(b => b.rate)) : 0;

  return (
    <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
      <h3 className="text-lg font-bold text-slate-800 mb-4">Répartition par Tranche</h3>

      <div className="relative h-48 w-full mb-6">
        <canvas ref={canvasRef} />
      </div>

      {/* Légende */}
      <div className="flex flex-wrap gap-4 text-sm text-slate-600 mb-6 justify-center">
        {bracketData.map((b, i) => (
          <div key={i} className="flex items-center space-x-1.5">
            <span className="w-3 h-3 rounded-full" style={{ backgroundColor: b.color }}></span>
            <span>{b.label}</span>
          </div>
        ))}
      </div>

      {/* Optimisation PER */}
      <div className="bg-slate-50 rounded-xl p-5 border border-slate-200">
        <div className="flex items-center space-x-2 mb-2">
          <Lightbulb size={18} className="text-amber-500 flex-shrink-0" fill="currentColor" />
          <h4 className="font-bold text-slate-800">Optimisation PER</h4>
        </div>

        {currentTmi > 0 && perSimulation.investAmount > 0 ? (
          <>
            <p className="text-sm text-slate-600 mb-4">{perSimulation.message}</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <span className="text-xs text-slate-500 uppercase font-bold block mb-1">À investir</span>
                <div className="p-2.5 bg-white border border-slate-300 rounded-lg font-mono text-slate-800 font-semibold">
                  {perSimulation.investAmount.toLocaleString('fr-FR')} €
                </div>
                <span className="text-[11px] text-slate-500 block mt-1">
                  Plafond déduction max : 38 448 €
                </span>
              </div>
              <div>
                <span className="text-xs text-green-700 uppercase font-bold block mb-1">Gain impôt</span>
                <div className="p-2.5 bg-green-50 border border-green-200 rounded-lg font-mono text-green-800 font-bold">
                  {perSimulation.savingAmount.toLocaleString('fr-FR')} €
                </div>
              </div>
            </div>
          </>
        ) : (
          <p className="text-sm text-slate-500 italic">
            {perSimulation.message || "Le PER n'offre pas d'avantage fiscal immédiat pour les foyers non imposables."}
          </p>
        )}
      </div>
    </div>
  );
};