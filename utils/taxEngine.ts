import { TaxInputs, SimulationResult, TaxBracketData } from '../types.ts';

export const DEFAULT_VALUES: TaxInputs = {
    situation: 'Couple',
    children: 1,
    sharedCustodyChildren: 0,
    isIsolatedParent: false,
    raisedChildFiveYears: false,
    specialHalfParts: 0,
    salary1: 45000,
    realExpenses1: 0,
    treatAsRNI1: false,
    per1: 0,
    perCeiling1: 4637, 
    salary2: 30000,
    realExpenses2: 0,
    treatAsRNI2: false,
    per2: 0,
    perCeiling2: 4637, 
    commonCharges: 0,
    reduction: 0
};

const TAX_BRACKETS = [
    { limit: 11600, rate: 0.00, label: '0%', color: '#60a5fa' },
    { limit: 29579, rate: 0.11, label: '11%', color: '#34d399' },
    { limit: 84577, rate: 0.30, label: '30%', color: '#facc15' },
    { limit: 181917, rate: 0.41, label: '41%', color: '#f97316' },
    { limit: 999999999, rate: 0.45, label: '45%', color: '#dc2626' }
];

const THRESHOLDS = {
    DEDUCTION_10_PERCENT_MAX: 14555,
    DEDUCTION_10_PERCENT_MIN: 509,
    PFQF_CEILING: 1807,
    PFQF_ISOLATED_PARENT_FIRST_CHILD: 4262,
    PFQF_ISOLATED_PARENT_SHARED_HALF: 2131,
    PFQF_SINGLE_RAISED_CHILD_5Y: 1079,
    PFQF_EXTRA_REDUCTION_SPECIAL: 1801,
    DECOTE_SINGLE_MAX: 897,
    DECOTE_SINGLE_THRESHOLD: 1982,
    DECOTE_COUPLE_MAX: 1483,
    DECOTE_COUPLE_THRESHOLD: 3277,
    DECOTE_RATE: 0.4525,
    RECOUVREMENT_THRESHOLD: 61,
    MAX_PER_DEDUCTION: 38448,
};

function calculateDeduction(salary: number, realExpenses: number): number {
    if (salary === 0) return 0;
    const d = Math.min(salary * 0.10, THRESHOLDS.DEDUCTION_10_PERCENT_MAX);
    const finalD = Math.min(salary, Math.max(d, THRESHOLDS.DEDUCTION_10_PERCENT_MIN));
    return Math.max(finalD, realExpenses);
}

function calculatePartsAndCaps(inputs: TaxInputs) {
    const numChildren = Math.max(0, Math.floor(inputs.children));
    const sharedCount = Math.min(numChildren, Math.max(0, Math.floor(inputs.sharedCustodyChildren || 0)));
    const fullCount = numChildren - sharedCount;
    const isCouple = inputs.situation === 'Couple';
    const isVeuf = inputs.situation === 'Veuf';
    const isIsolatedParent = inputs.situation === 'Célibataire' && numChildren > 0 && Boolean(inputs.isIsolatedParent);
    const raisedChildFiveYears = !isCouple && numChildren === 0 && Boolean(inputs.raisedChildFiveYears);
    const specialHalves = Math.max(0, Math.floor(inputs.specialHalfParts || 0));

    const partsBase = isCouple ? 2 : 1;
    let partsWithoutSpecial = isCouple ? 2 : (isVeuf && numChildren > 0 ? 2 : 1);
    let capWithoutSpecial = 0;

    if (isVeuf && numChildren > 0) {
        capWithoutSpecial += 2 * THRESHOLDS.PFQF_CEILING;
    }

    if (isIsolatedParent) {
        if (fullCount >= 1) {
            partsWithoutSpecial += 1;
            capWithoutSpecial += THRESHOLDS.PFQF_ISOLATED_PARENT_FIRST_CHILD;

            for (let i = 2; i <= fullCount; i++) {
                const p = i === 2 ? 0.5 : 1;
                partsWithoutSpecial += p;
                capWithoutSpecial += p * 2 * THRESHOLDS.PFQF_CEILING;
            }
            for (let j = 1; j <= sharedCount; j++) {
                const rank = fullCount + j;
                const p = rank <= 2 ? 0.25 : 0.5;
                partsWithoutSpecial += p;
                capWithoutSpecial += p * 2 * THRESHOLDS.PFQF_CEILING;
            }
        } else {
            for (let j = 1; j <= sharedCount; j++) {
                if (j <= 2) {
                    partsWithoutSpecial += 0.5;
                    capWithoutSpecial += THRESHOLDS.PFQF_ISOLATED_PARENT_SHARED_HALF;
                } else {
                    partsWithoutSpecial += 0.5;
                    capWithoutSpecial += THRESHOLDS.PFQF_CEILING;
                }
            }
        }
    } else {
        for (let i = 1; i <= fullCount; i++) {
            const p = i <= 2 ? 0.5 : 1;
            partsWithoutSpecial += p;
            capWithoutSpecial += p * 2 * THRESHOLDS.PFQF_CEILING;
        }
        for (let j = 1; j <= sharedCount; j++) {
            const rank = fullCount + j;
            const p = rank <= 2 ? 0.25 : 0.5;
            partsWithoutSpecial += p;
            capWithoutSpecial += p * 2 * THRESHOLDS.PFQF_CEILING;
        }
    }

    if (raisedChildFiveYears) {
        partsWithoutSpecial += 0.5;
        capWithoutSpecial += THRESHOLDS.PFQF_SINGLE_RAISED_CHILD_5Y;
    }

    const partsFoyer = partsWithoutSpecial + specialHalves * 0.5;

    return {
        partsBase,
        partsWithoutSpecial,
        capWithoutSpecial,
        specialHalves,
        partsFoyer,
    };
}

function calculateTaxBrut(rni: number, parts: number) {
    const qf = rni / parts;
    let totalTaxBrut = 0;
    let prevLimit = 0;
    const bracketData: TaxBracketData[] = [];
    const details: string[] = [];
    let highestRate = 0;

    for (const bracket of TAX_BRACKETS) {
        const taxableInBracket = Math.min(qf, bracket.limit) - prevLimit;
        if (taxableInBracket > 0) {
            const taxInBracket = taxableInBracket * bracket.rate;
            totalTaxBrut += taxInBracket;
            const totalForHousehold = taxInBracket * parts;
            const householdNote = parts !== 1 ? ` (soit ${Math.round(totalForHousehold)}€ pour ${parts} parts)` : '';
            details.push(`Tranche ${bracket.label} : ${Math.round(taxableInBracket)}€ * ${Math.round(bracket.rate * 100)}% = ${Math.round(taxInBracket)}€${householdNote}`);
            bracketData.push({ label: bracket.label, rate: bracket.rate, amount: taxableInBracket, color: bracket.color });
            if (bracket.rate > 0) highestRate = bracket.rate;
        }
        prevLimit = bracket.limit;
        if (qf <= bracket.limit) break;
    }
    if (details.length === 0) {
        details.push('Tranche 0% : 0€ * 0% = 0€');
    }
    return { tax: Math.round(totalTaxBrut * parts), highestRate, qf, bracketData, details };
}

function applyDecote(tax: number, isCouple: boolean) {
    const maxDecote = isCouple ? THRESHOLDS.DECOTE_COUPLE_MAX : THRESHOLDS.DECOTE_SINGLE_MAX;
    const threshold = isCouple ? THRESHOLDS.DECOTE_COUPLE_THRESHOLD : THRESHOLDS.DECOTE_SINGLE_THRESHOLD;
    
    if (tax <= 0 || tax > threshold) return { tax, amount: 0 };
    const decoteAmount = maxDecote - Math.round(tax * THRESHOLDS.DECOTE_RATE);
    const applied = Math.max(0, Math.min(decoteAmount, tax));
    return { tax: Math.max(0, tax - applied), amount: applied };
}

const CEHR_BRACKETS = [
    { situation: 'Célibataire', lower: 0, upper: 250000, rate: 0.00 },
    { situation: 'Célibataire', lower: 250000, upper: 500000, rate: 0.03 },
    { situation: 'Célibataire', lower: 500000, upper: Infinity, rate: 0.04 },
    { situation: 'Couple', lower: 0, upper: 500000, rate: 0.00 },
    { situation: 'Couple', lower: 500000, upper: 1000000, rate: 0.03 },
    { situation: 'Couple', lower: 1000000, upper: Infinity, rate: 0.04 },
];

function calculateCEHR(rfr: number, situation: string): number {
    let cehr = 0;
    const situationToUse = situation === 'Couple' ? 'Couple' : 'Célibataire';
    const brackets = CEHR_BRACKETS.filter(b => b.situation === situationToUse);

    for (const bracket of brackets) {
        if (bracket.rate > 0 && rfr > bracket.lower) {
            const taxableInBand = Math.min(rfr, bracket.upper) - bracket.lower;
            cehr += taxableInBand * bracket.rate;
        }
    }
    return Math.round(cehr);
}

export function runSimulation(inputs: TaxInputs): SimulationResult {
    const isCouple = inputs.situation === 'Couple';
    const s1_net = inputs.salary1 - calculateDeduction(inputs.salary1, inputs.realExpenses1);
    const s2_net = isCouple ? (inputs.salary2 - calculateDeduction(inputs.salary2, inputs.realExpenses2)) : 0;
    
    const perDeducted1 = Math.min(Math.max(0, inputs.per1 || 0), Math.max(0, inputs.perCeiling1 || 0));
    const perDeducted2 = isCouple ? Math.min(Math.max(0, inputs.per2 || 0), Math.max(0, inputs.perCeiling2 || 0)) : 0;
    const totalPerDeducted = perDeducted1 + perDeducted2;

    const rfr = Math.max(0, s1_net + s2_net - inputs.commonCharges);
    const rni = Math.max(0, rfr - totalPerDeducted);
    const { partsBase, partsWithoutSpecial, capWithoutSpecial, specialHalves, partsFoyer } = calculatePartsAndCaps(inputs);
    
    // --- CALCUL AVEC PLAFONNEMENT DU QUOTIENT FAMILIAL (PQF) ---
    // 1. Calcul classique avec toutes les parts
    const resBrutFull = calculateTaxBrut(rni, partsFoyer);
    
    // 2. Calcul sans les parts supplémentaires (parts de base)
    const resBrutBase = calculateTaxBrut(rni, partsBase);
    
    // 3. Calcul intermédiaire sans les demi-parts spéciales (invalidité / anciens combattants / veuves de guerre)
    const resBrutNoSpecial = specialHalves > 0
        ? calculateTaxBrut(rni, partsWithoutSpecial)
        : resBrutFull;

    const taxNoSpecialCapped = partsWithoutSpecial > partsBase
        ? Math.max(resBrutNoSpecial.tax, Math.max(0, resBrutBase.tax - capWithoutSpecial))
        : resBrutBase.tax;

    // Plafond standard des demi-parts spéciales (1 807 € par demi-part)
    const taxBeforeRCV = specialHalves > 0
        ? Math.max(resBrutFull.tax, Math.max(0, taxNoSpecialCapped - specialHalves * THRESHOLDS.PFQF_CEILING))
        : taxNoSpecialCapped;

    // Réduction complémentaire jusqu'à 1 801 € par demi-part spéciale (total 3 608 € avec le plafond standard de 1 807 €)
    const rcvReduction = specialHalves > 0 && taxBeforeRCV > resBrutFull.tax
        ? Math.min(taxBeforeRCV - resBrutFull.tax, specialHalves * THRESHOLDS.PFQF_EXTRA_REDUCTION_SPECIAL)
        : 0;

    const taxBeforeDecote = Math.max(0, taxBeforeRCV - rcvReduction);
    const avantagePartsSupp = resBrutBase.tax - resBrutFull.tax;
    const isCapped = taxBeforeDecote > resBrutFull.tax;
    const effectiveCap = isCapped
        ? (resBrutBase.tax - taxBeforeDecote)
        : (capWithoutSpecial + specialHalves * (THRESHOLDS.PFQF_CEILING + THRESHOLDS.PFQF_EXTRA_REDUCTION_SPECIAL));
    
    // 4. Application de la décote
    const decoteResult = applyDecote(taxBeforeDecote, isCouple);
    const taxBasePAS = decoteResult.tax; 
    
    let finalTax = Math.max(0, taxBasePAS - inputs.reduction);
    if (finalTax < THRESHOLDS.RECOUVREMENT_THRESHOLD) finalTax = 0;

    // 5. Contribution Exceptionnelle sur les Hauts Revenus (CEHR)
    const cehr = calculateCEHR(rfr, inputs.situation);
    const totalTax = finalTax + cehr;

    // --- CALCUL DES TAUX PAS (INDIVIDUALISÉS) ---
    const pas = { tauxFoyer: 0, tauxD1: 0, tauxD2: 0 };
    const totalGross = inputs.salary1 + (isCouple ? inputs.salary2 : 0);

    if (totalGross > 0) {
        pas.tauxFoyer = (taxBasePAS / totalGross) * 100;
        
        if (isCouple && inputs.salary1 > 0 && inputs.salary2 > 0) {
            const isS1Min = inputs.salary1 <= inputs.salary2;
            const salMin = isS1Min ? inputs.salary1 : inputs.salary2;
            const netMin = isS1Min ? s1_net : s2_net;
            const salMax = isS1Min ? inputs.salary2 : inputs.salary1;

            // Individualisation : Conjoint faible avec ses parts (1) + moitié des charges
            const partsIndiv = 1 + ((partsFoyer - 2) / 2);
            const resMinBrut = calculateTaxBrut(netMin, partsIndiv);
            const resMinDecote = applyDecote(resMinBrut.tax, false); // Décote célibataire
            
            const rateMin = (resMinDecote.tax / salMin) * 100;
            const rateMax = ((taxBasePAS - resMinDecote.tax) / salMax) * 100;

            if (isS1Min) {
                pas.tauxD1 = rateMin;
                pas.tauxD2 = rateMax;
            } else {
                pas.tauxD1 = rateMax;
                pas.tauxD2 = rateMin;
            }
        } else {
            pas.tauxD1 = pas.tauxFoyer;
            pas.tauxD2 = isCouple ? (inputs.salary2 > 0 ? pas.tauxFoyer : 0) : 0;
        }
    }

    const effectiveRes = isCapped ? resBrutBase : resBrutFull;
    const effectiveParts = isCapped ? partsBase : partsFoyer;

    const details = [
        `RNI : ${Math.round(rni)}€ | Parts : ${partsFoyer} | QF : ${Math.round(resBrutFull.qf)}€`,
        ...(isCapped ? [`Calcul barème sur ${partsBase} part${partsBase > 1 ? 's' : ''} de base (QF : ${Math.round(resBrutBase.qf)}€) :`] : []),
        ...effectiveRes.details,
        `Total barème (${effectiveParts} part${effectiveParts > 1 ? 's' : ''}) : ${effectiveRes.tax}€`,
        isCapped
            ? `Plafonnement QF appliqué (avantage fiscal : -${Math.round(effectiveCap)}€)`
            : "Plafonnement QF non atteint",
    ];
    if (rcvReduction > 0) {
        details.push(`Réduction complémentaire (invalidité / combattant / veuve de guerre) : -${rcvReduction}€`);
    }
    if (decoteResult.amount > 0) {
        details.push(`Décote appliquée : -${Math.round(decoteResult.amount)}€`);
    }
    if (totalPerDeducted > 0) {
        details.push(`Versement PER déduit : -${Math.round(totalPerDeducted)}€`);
    }
    if (cehr > 0) {
        details.push(`CEHR (Contribution Hauts Revenus) : +${cehr}€`);
    }

    // --- OPTIMISATION PER ---
    let perInvest = 0;
    let perSaving = 0;
    let perMessage = "";
    const effectiveTmi = isCapped ? resBrutBase.highestRate : resBrutFull.highestRate;
    const lowerBracketIndex = TAX_BRACKETS.findIndex(b => b.rate === effectiveTmi) - 1;
    if (effectiveTmi > 0 && lowerBracketIndex >= 0) {
        const lowerBracket = TAX_BRACKETS[lowerBracketIndex];
        const partsForMarginal = isCapped ? partsBase : partsFoyer;
        const currentQfForTmi = rni / partsForMarginal;
        const rniToInvest = Math.max(0, (currentQfForTmi - lowerBracket.limit) * partsForMarginal);
        const remainingMaxPer = Math.max(0, THRESHOLDS.MAX_PER_DEDUCTION - totalPerDeducted);
        const neededRounded = Math.round(rniToInvest);

        if (remainingMaxPer <= 0) {
            perInvest = 0;
            perSaving = 0;
            perMessage = `Plafond maximum de déduction PER (${THRESHOLDS.MAX_PER_DEDUCTION.toLocaleString('fr-FR')} €) déjà atteint.`;
        } else if (neededRounded > remainingMaxPer) {
            perInvest = Math.round(remainingMaxPer);
            perSaving = Math.round(perInvest * effectiveTmi);
            perMessage = totalPerDeducted > 0
                ? `TMI Effectif : ${Math.round(effectiveTmi * 100)}%. Plafonné au solde disponible de ${perInvest.toLocaleString('fr-FR')} € (déduction max de ${THRESHOLDS.MAX_PER_DEDUCTION.toLocaleString('fr-FR')} €, sur ${neededRounded.toLocaleString('fr-FR')} € pour changer de tranche).`
                : `TMI Effectif : ${Math.round(effectiveTmi * 100)}%. Plafonné à la déduction max de ${THRESHOLDS.MAX_PER_DEDUCTION.toLocaleString('fr-FR')} € (sur ${neededRounded.toLocaleString('fr-FR')} € pour changer de tranche).`;
        } else {
            perInvest = neededRounded;
            perSaving = Math.round(rniToInvest * effectiveTmi);
            perMessage = `TMI Effectif : ${Math.round(effectiveTmi * 100)}%. Montant à investir pour baisser d'une tranche.`;
        }
    }

    return {
        rbg: inputs.salary1 + inputs.salary2,
        rni, rfr, parts: partsFoyer, qf: resBrutFull.qf,
        finalTax, cehr, totalTax, tmi: effectiveTmi,
        pas,
        details,
        bracketData: isCapped ? resBrutBase.bracketData : resBrutFull.bracketData,
        pfqf: { isCapped, advantage: avantagePartsSupp, cap: effectiveCap, taxBase: resBrutBase.tax, rcvReduction, taxBeforeRCV },
        decote: { amount: decoteResult.amount, taxBeforeDecote },
        perWarning: {
            isPer1Capped: inputs.per1 > inputs.perCeiling1,
            isPer2Capped: isCouple && inputs.per2 > inputs.perCeiling2
        },
        perSimulation: { investAmount: perInvest, savingAmount: perSaving, message: perMessage }
    };
}