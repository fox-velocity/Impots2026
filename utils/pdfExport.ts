import { jsPDF } from 'jspdf';
import { SimulationResult, TaxInputs } from '../types.ts';

export interface PdfExportMeta {
  userName: string;
  userEmail?: string | null;
  simulatedAt: Date;
}

function cleanPdfText(text: string): string {
  return text
    .replace(/[\u202F\u00A0]/g, ' ')
    .replace(/[’‘]/g, "'");
}

function formatEuro(val: number): string {
  const rounded = Math.round(val);
  const formatted = Math.abs(rounded)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  return `${rounded < 0 ? '-' : ''}${formatted} €`;
}

function formatPercent(val: number): string {
  return `${val.toFixed(1).replace('.', ',')} %`;
}

function getSituationLabel(situation: TaxInputs['situation']): string {
  if (situation === 'Couple') return 'Couple (Marié / PACSé)';
  if (situation === 'Veuf') return 'Veuf ou Veuve';
  return 'Célibataire / Divorcé';
}

export function exportSimulationPdf(
  inputs: TaxInputs,
  results: SimulationResult,
  meta: PdfExportMeta
): void {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 15;
  const contentWidth = pageWidth - margin * 2;
  let y = 16;

  const ensureSpace = (neededMm: number) => {
    if (y + neededMm > pageHeight - 18) {
      doc.addPage();
      y = 18;
    }
  };

  const drawSectionTitle = (title: string) => {
    ensureSpace(14);
    doc.setFillColor(238, 242, 255);
    doc.roundedRect(margin, y, contentWidth, 8, 1.5, 1.5, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.5);
    doc.setTextColor(49, 46, 129);
    doc.text(cleanPdfText(title), margin + 3, y + 5.5);
    y += 12;
  };

  const drawKeyValueRow = (label: string, value: string, boldValue = false) => {
    ensureSpace(7);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    doc.setTextColor(71, 85, 105);
    doc.text(cleanPdfText(label), margin + 2, y);

    doc.setFont('helvetica', boldValue ? 'bold' : 'normal');
    doc.setTextColor(15, 23, 42);
    doc.text(cleanPdfText(value), pageWidth - margin - 2, y, { align: 'right' });

    doc.setDrawColor(226, 232, 240);
    doc.line(margin + 2, y + 2, pageWidth - margin - 2, y + 2);
    y += 6.5;
  };

  // En-tête principal
  doc.setFillColor(79, 70, 229);
  doc.roundedRect(margin, y, contentWidth, 26, 2.5, 2.5, 'F');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.setTextColor(255, 255, 255);
  doc.text('Simulateur Impôt 2026', margin + 5, y + 9);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(224, 231, 255);
  doc.text(
    "Calcul de l'impôt 2027 sur les revenus 2026 et optimisation PER",
    margin + 5,
    y + 15.5
  );

  const dateStr = meta.simulatedAt.toLocaleDateString('fr-FR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
  const timeStr = meta.simulatedAt.toLocaleTimeString('fr-FR', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });

  doc.setFontSize(8.5);
  doc.setTextColor(255, 255, 255);
  doc.text(
    cleanPdfText(`Utilisateur : ${meta.userName}`),
    pageWidth - margin - 5,
    y + 9,
    { align: 'right' }
  );
  if (meta.userEmail && meta.userEmail !== meta.userName) {
    doc.setTextColor(224, 231, 255);
    doc.text(cleanPdfText(meta.userEmail), pageWidth - margin - 5, y + 14.5, {
      align: 'right',
    });
  }
  doc.setTextColor(255, 255, 255);
  doc.text(
    cleanPdfText(`Simulation du ${dateStr} à ${timeStr}`),
    pageWidth - margin - 5,
    y + 20.5,
    { align: 'right' }
  );

  y += 33;

  // 1. Paramètres du foyer
  drawSectionTitle('1. Situation du foyer et paramètres saisis');
  drawKeyValueRow('Situation familiale', getSituationLabel(inputs.situation));
  drawKeyValueRow('Enfants à charge', String(inputs.children));
  if (inputs.children > 0 && inputs.sharedCustodyChildren > 0) {
    drawKeyValueRow('Dont enfants en garde alternée', String(inputs.sharedCustodyChildren));
  }
  if (inputs.isIsolatedParent) {
    drawKeyValueRow('Parent isolé (Case T)', 'Oui');
  }
  if (inputs.raisedChildFiveYears) {
    drawKeyValueRow('Enfant élevé seul pendant 5 ans (Case L)', 'Oui');
  }
  if (inputs.specialHalfParts > 0) {
    drawKeyValueRow(
      'Demi-parts spéciales (invalidité / ancien combattant)',
      String(inputs.specialHalfParts)
    );
  }
  drawKeyValueRow('Salaire Net Imposable D1 (1AJ)', formatEuro(inputs.salary1));
  drawKeyValueRow('Frais réels D1 (1AK)', formatEuro(inputs.realExpenses1));
  drawKeyValueRow('Versement PER D1 (6NS)', formatEuro(inputs.per1));
  drawKeyValueRow('Plafond de déduction PER D1', formatEuro(inputs.perCeiling1));

  if (inputs.situation === 'Couple') {
    drawKeyValueRow('Salaire Net Imposable D2 (1BJ)', formatEuro(inputs.salary2));
    drawKeyValueRow('Frais réels D2 (1BK)', formatEuro(inputs.realExpenses2));
    drawKeyValueRow('Versement PER D2 (6NT)', formatEuro(inputs.per2));
    drawKeyValueRow('Plafond de déduction PER D2', formatEuro(inputs.perCeiling2));
  }
  drawKeyValueRow('Autres charges déductibles', formatEuro(inputs.commonCharges));
  drawKeyValueRow("Réductions / Crédits d'impôt", formatEuro(inputs.reduction));

  y += 4;

  // 2. Résultats de la simulation
  drawSectionTitle('2. Résultats de la simulation');
  drawKeyValueRow('Revenu Fiscal de Référence (RFR)', formatEuro(results.rfr));
  drawKeyValueRow('Revenu Net Imposable (RNI)', formatEuro(results.rni));
  drawKeyValueRow('Nombre de parts fiscales', results.parts.toString().replace('.', ','));
  drawKeyValueRow('Quotient Familial (QF)', formatEuro(results.qf));
  drawKeyValueRow("Taux Marginal d'Imposition (TMI)", formatPercent(results.tmi * 100), true);
  drawKeyValueRow(
    'Impôt brut (droits simples)',
    formatEuro(
      results.pfqf.rcvReduction > 0
        ? results.pfqf.taxBeforeRCV
        : results.decote.taxBeforeDecote
    )
  );
  if (results.pfqf.isCapped) {
    drawKeyValueRow('Plafonnement du quotient familial', `Plafonné (avantage ${formatEuro(results.pfqf.cap)})`);
  }
  if (results.pfqf.rcvReduction > 0) {
    drawKeyValueRow('Réduction complémentaire (demi-parts spéciales)', `- ${formatEuro(results.pfqf.rcvReduction)}`);
  }
  drawKeyValueRow('Décote appliquée', formatEuro(results.decote.amount));
  drawKeyValueRow(
    results.cehr > 0 ? 'Impôt net (hors CEHR)' : 'Impôt net après décote',
    formatEuro(results.finalTax),
    true
  );
  if (results.cehr > 0) {
    drawKeyValueRow('Contribution Exceptionnelle Hauts Revenus (CEHR)', formatEuro(results.cehr));
  }
  drawKeyValueRow('TOTAL À PAYER', formatEuro(results.totalTax), true);

  y += 4;

  // 3. Prélèvement à la source
  drawSectionTitle('3. Prélèvement à la source estimé');
  drawKeyValueRow('Taux Déclarant 1', formatPercent(results.pas.tauxD1));
  if (inputs.situation === 'Couple') {
    drawKeyValueRow('Taux Déclarant 2', formatPercent(results.pas.tauxD2));
  }
  drawKeyValueRow('Taux du Foyer', formatPercent(results.pas.tauxFoyer), true);

  y += 4;

  // 4. Optimisation PER
  drawSectionTitle('4. Optimisation PER');
  if (results.perSimulation.investAmount > 0) {
    drawKeyValueRow(
      "Versement PER conseillé pour changer de tranche",
      formatEuro(results.perSimulation.investAmount)
    );
    drawKeyValueRow(
      "Économie d'impôt estimée",
      formatEuro(results.perSimulation.savingAmount),
      true
    );
    ensureSpace(8);
    doc.setFont('helvetica', 'italic');
    doc.setFontSize(8.5);
    doc.setTextColor(71, 85, 105);
    doc.text(cleanPdfText(results.perSimulation.message), margin + 2, y);
    y += 7;
  } else {
    ensureSpace(8);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(71, 85, 105);
    doc.text(
      cleanPdfText("Aucune optimisation de tranche PER applicable (TMI à 0 %)."),
      margin + 2,
      y
    );
    y += 7;
  }

  // Avertissement légal en bas de document
  ensureSpace(18);
  y += 4;
  doc.setFillColor(255, 251, 235);
  doc.setDrawColor(245, 158, 11);
  doc.roundedRect(margin, y, contentWidth, 16, 1.5, 1.5, 'FD');
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(120, 53, 15);
  const disclaimer =
    "Avertissement : cette simulation est fournie à titre indicatif et ne constitue pas un document officiel. Les résultats peuvent évoluer selon la loi de finances. Seule la déclaration sur www.impots.gouv.fr fait foi.";
  const disclaimerLines = doc.splitTextToSize(cleanPdfText(disclaimer), contentWidth - 6) as string[];
  doc.text(disclaimerLines, margin + 3, y + 5.5);

  const fileStamp = `${meta.simulatedAt.getFullYear()}${String(
    meta.simulatedAt.getMonth() + 1
  ).padStart(2, '0')}${String(meta.simulatedAt.getDate()).padStart(2, '0')}-${String(
    meta.simulatedAt.getHours()
  ).padStart(2, '0')}${String(meta.simulatedAt.getMinutes()).padStart(2, '0')}`;

  doc.save(`simulation-impot-2026-${fileStamp}.pdf`);
}
