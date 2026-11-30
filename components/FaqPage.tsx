import React from 'react';
import { HelpCircle, ArrowLeft, ExternalLink } from 'lucide-react';

interface FaqPageProps {
  onBackToSimulator: () => void;
}

interface FaqItem {
  number: number;
  question: string;
  answer: React.ReactNode;
}

const FAQ_ITEMS: FaqItem[] = [
  {
    number: 1,
    question: "Ce simulateur donne-t-il le montant officiel de mon impôt ?",
    answer: (
      <>
        Non. Ce simulateur fournit une estimation de votre impôt sur le revenu à partir des
        informations que vous renseignez et des règles fiscales intégrées dans l&apos;outil. Le
        montant définitif est établi par l&apos;administration fiscale après le dépôt et le
        traitement de votre déclaration.
      </>
    ),
  },
  {
    number: 2,
    question: "Quelles années fiscales sont concernées ?",
    answer: (
      <>
        Ce simulateur concerne les revenus perçus en 2026, qui feront l&apos;objet d&apos;une
        déclaration en 2027 et seront imposés en 2027. Les règles fiscales, notamment le barème de
        l&apos;impôt, peuvent évoluer avec l&apos;adoption de la loi de finances pour 2027. Pensez à
        vérifier la version du barème utilisée par le simulateur.
      </>
    ),
  },
  {
    number: 3,
    question: "Comment est calculé l'impôt sur le revenu ?",
    answer: (
      <>
        Le calcul repose principalement sur votre revenu net imposable et le nombre de parts de
        votre foyer fiscal (quotient familial). Le revenu imposable est divisé par le nombre de
        parts, puis soumis au barème progressif de l&apos;impôt sur le revenu. Le résultat est
        ensuite ajusté en fonction de différents mécanismes, notamment la décote et le plafonnement
        du quotient familial, lorsque ceux-ci sont applicables.
      </>
    ),
  },
  {
    number: 4,
    question: "Quel est le plafond du quotient familial ?",
    answer: (
      <>
        Le quotient familial permet de tenir compte de la composition de votre foyer fiscal et
        notamment du nombre d&apos;enfants à charge. Toutefois, l&apos;avantage fiscal procuré par
        les demi-parts supplémentaires est plafonné selon des limites fixées par la
        réglementation. Le simulateur prend en compte ce plafonnement selon les paramètres fiscaux
        intégrés dans sa version.
      </>
    ),
  },
  {
    number: 5,
    question: "Que dois-je saisir dans les champs de revenus ?",
    answer: (
      <>
        Renseignez les montants annuels correspondant à votre situation, en vous appuyant sur vos
        bulletins de salaire, relevés de pensions, justificatifs de revenus ou documents fiscaux.
        Veillez à utiliser les montants demandés par chaque champ et à ne pas confondre revenu brut,
        revenu net imposable et revenu après déduction des frais professionnels. En cas de doute,
        consultez vos documents fiscaux ou l&apos;administration.
      </>
    ),
  },
  {
    number: 6,
    question: "Comment sont pris en compte les frais professionnels ?",
    answer: (
      <>
        Par défaut, les salaires bénéficient généralement d&apos;une déduction forfaitaire de 10 %
        pour frais professionnels, dans les limites prévues par la réglementation. Vous pouvez
        choisir les frais réels si cette option est plus avantageuse pour votre situation. Dans ce
        cas, indiquez le montant annuel de vos frais dans le champ correspondant. Les deux options
        ne se cumulent pas pour un même revenu.
      </>
    ),
  },
  {
    number: 7,
    question: "À quoi correspond le PER et quel est son avantage fiscal ?",
    answer: (
      <>
        Le Plan d&apos;Épargne Retraite (PER) permet, sous certaines conditions, de déduire les
        versements volontaires de votre revenu imposable. Cette déduction est soumise à un plafond
        personnel qui dépend notamment de vos revenus professionnels et des plafonds disponibles.
        L&apos;économie d&apos;impôt dépend de votre tranche marginale d&apos;imposition et du
        montant effectivement déductible. Le simulateur permet d&apos;estimer l&apos;incidence de
        ces versements sur votre imposition.
      </>
    ),
  },
  {
    number: 8,
    question: "Pourquoi le résultat peut-il différer de mon avis d'imposition ?",
    answer: (
      <>
        Plusieurs raisons peuvent expliquer un écart : des revenus ou des charges non renseignés,
        des crédits ou réductions d&apos;impôt, des situations familiales particulières, des revenus
        soumis à des règles spécifiques ou des évolutions de la réglementation. Le prélèvement à la
        source déjà effectué peut également expliquer une différence entre l&apos;impôt calculé et
        le solde restant à payer. Le simulateur ne prend en compte que les éléments prévus dans son
        périmètre de calcul.
      </>
    ),
  },
  {
    number: 9,
    question: "Les montants saisis sont-ils enregistrés ?",
    answer: (
      <>
        La simulation peut être réalisée directement dans votre navigateur, sans création de compte.
        Une fonction de connexion ou de synchronisation peut être proposée en option pour
        sauvegarder vos simulations. Dans ce cas, consultez les informations affichées lors de la
        connexion pour connaître les données concernées et leurs modalités de conservation.
      </>
    ),
  },
  {
    number: 10,
    question: "Le simulateur est-il gratuit et confidentiel ?",
    answer: (
      <>
        Le simulateur est accessible gratuitement. Son utilisation sans connexion permet
        d&apos;effectuer une simulation directement depuis votre navigateur. Si vous utilisez une
        fonction facultative de sauvegarde ou de synchronisation, les modalités de traitement des
        données sont celles indiquées lors de son activation.
      </>
    ),
  },
  {
    number: 11,
    question: "Où vérifier ou déclarer officiellement mon impôt ?",
    answer: (
      <>
        Pour consulter les informations officielles, effectuer votre déclaration ou utiliser le
        simulateur de l&apos;administration fiscale, rendez-vous sur le site{' '}
        <a
          href="https://www.impots.gouv.fr/"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 font-semibold text-indigo-600 underline hover:text-indigo-700 transition-colors"
        >
          <span>impots.gouv.fr</span>
          <ExternalLink size={13} />
        </a>
        . Ce simulateur indépendant constitue un outil d&apos;aide à l&apos;estimation et ne
        remplace ni la déclaration officielle ni les informations communiquées par
        l&apos;administration fiscale.
      </>
    ),
  },
];

export const FaqPage: React.FC<FaqPageProps> = ({ onBackToSimulator }) => {
  return (
    <section
      className="faq bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden"
      aria-labelledby="faq-titre"
    >
      <div className="bg-white border-b border-slate-200 px-6 py-6 md:px-8 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center space-x-3 mb-2">
            <div className="p-2 bg-indigo-600 rounded-lg text-white">
              <HelpCircle size={24} />
            </div>
            <h2 id="faq-titre" className="text-2xl font-extrabold text-slate-900">
              Questions fréquentes sur le simulateur d&apos;impôt 2026
            </h2>
          </div>
          <p className="text-slate-500 max-w-2xl text-sm sm:text-base">
            Retrouvez les réponses essentielles sur le calcul de l&apos;impôt 2027 sur les revenus
            2026, les frais professionnels, le PER et la confidentialité de vos données.
          </p>
        </div>

        <button
          type="button"
          onClick={onBackToSimulator}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm font-semibold border border-slate-200 transition-colors flex-shrink-0 cursor-pointer"
        >
          <ArrowLeft size={16} />
          <span>Retour au simulateur</span>
        </button>
      </div>

      <div className="p-4 md:p-8 space-y-4">
        {FAQ_ITEMS.map((item) => (
          <article
            key={item.number}
            className="bg-slate-50/50 border border-slate-200 rounded-xl p-5 transition-colors"
          >
            <h3 className="text-base sm:text-lg font-bold text-slate-800 mb-2 flex items-start gap-2.5">
              <span className="inline-flex items-center justify-center w-6 h-6 rounded-md bg-indigo-600 text-white text-xs font-extrabold flex-shrink-0 mt-0.5">
                {item.number}
              </span>
              <span>{item.question}</span>
            </h3>
            <p className="text-sm text-slate-600 leading-relaxed pl-8 sm:pl-9">
              {item.answer}
            </p>
          </article>
        ))}

        <div className="pt-4 flex justify-end">
          <button
            type="button"
            onClick={onBackToSimulator}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-bold shadow-sm transition-colors cursor-pointer"
          >
            <ArrowLeft size={16} />
            <span>Revenir au simulateur</span>
          </button>
        </div>
      </div>
    </section>
  );
};
