import type { Messages } from '@/shared/i18n'

interface Help {
  subtitle: string
  steps: { title: string; text: string }[]
  wordsTitle: string
  words: { word: string; text: string }[]
}
export const HELP_MESSAGES: Messages<Help> = {
  nl: {
    subtitle: 'Van een zak mout tot een pint, en wat je onderweg boekt.',
    steps: [
      { title: 'Lijsten invullen', text: 'Eenmalig: je grondstoffen, leveranciers, klanten, verpakkingen en vaten.' },
      { title: 'Recepten maken', text: 'Per bier: hoeveel van elke grondstof er in een hectoliter gaat.' },
      { title: 'Een levering boeken', text: 'Komt er mout of hop binnen, dan noteer je het gewicht en het lotnummer op de zak. Zo kan je later terugvinden waar het in zit.' },
      { title: 'Een brouwsel plannen en brouwen', text: 'Drie dagen vooraf geef je het aan bij de douane. Op de brouwdag boek je wat er in de ketel gaat, en daarna af en toe een meting van de gisting.' },
      { title: 'Afvullen', text: 'Het bier gaat in flessen of vaten en krijgt een eigen lotnummer. Er zijn nog geen accijnzen verschuldigd: het staat onder schorsing.' },
      { title: 'Uitslaan en verkopen', text: 'Het bier verlaat het belastingentrepot, naar een klant of naar je eigen toog. Vanaf dan moet je er accijnzen op betalen.' },
      { title: 'Aangeven', text: 'Elke week tel je op wat er uitgeslagen is. gruitlog rekent het bedrag uit; jij dient het in tegen donderdag.' },
    ],
    wordsTitle: 'Woorden die je tegenkomt',
    words: [
      { word: 'Accijnzen', text: 'De belasting op bier. Hoe sterker het bier, hoe hoger.' },
      { word: 'Graden Plato', text: 'Hoeveel suiker er in het bier zat voor het gistte. Hierop worden de accijnzen berekend, niet op de alcohol.' },
      { word: 'Belastingentrepot', text: 'De erkende plaats waar bier mag staan zonder dat er al accijnzen op betaald zijn: meestal de brouwerij zelf.' },
      { word: 'Onder schorsing', text: 'Bier in het belastingentrepot. De accijnzen wachten nog.' },
      { word: 'Uitslag', text: 'Bier dat uit de schorsing gaat. Op dat moment worden de accijnzen verschuldigd.' },
      { word: 'Wort', text: 'Het zoete vocht uit de ketel, voor de gist erbij gaat.' },
      { word: 'Lot of partij', text: 'Een hoeveelheid met één nummer. Gaat er iets mis, dan weet je met dat nummer welk bier en welke klanten het zijn.' },
      { word: 'e-AD', text: 'Het elektronische document waarmee bier onder schorsing naar een andere erkende plaats reist.' },
    ],
  },
  fr: {
    subtitle: 'D’un sac de malt à une bière, et ce que vous enregistrez en chemin.',
    steps: [
      { title: 'Remplir les listes', text: 'Une seule fois : vos matières premières, fournisseurs, clients, conditionnements et cuves.' },
      { title: 'Créer les recettes', text: 'Par bière : combien de chaque matière première va dans un hectolitre.' },
      { title: 'Enregistrer une livraison', text: 'Quand du malt ou du houblon arrive, vous notez le poids et le numéro de lot du sac. Vous pourrez ainsi retrouver où il se trouve.' },
      { title: 'Prévoir un brassin et brasser', text: 'Trois jours avant, vous le déclarez à la douane. Le jour du brassage, vous enregistrez ce qui va dans la cuve, puis de temps en temps une mesure de la fermentation.' },
      { title: 'Conditionner', text: 'La bière va en bouteilles ou en fûts et reçoit son propre numéro de lot. Aucune accise n’est encore due : elle est en suspension.' },
      { title: 'Mettre à la consommation et vendre', text: 'La bière quitte l’entrepôt fiscal, vers un client ou votre propre comptoir. À partir de là, vous devez payer les accises.' },
      { title: 'Déclarer', text: 'Chaque semaine, vous additionnez ce qui est sorti. gruitlog calcule le montant ; vous l’introduisez pour le jeudi.' },
    ],
    wordsTitle: 'Les mots que vous rencontrerez',
    words: [
      { word: 'Accises', text: 'La taxe sur la bière. Plus la bière est forte, plus elle est élevée.' },
      { word: 'Degrés Plato', text: 'La quantité de sucre dans la bière avant la fermentation. Les accises se calculent là-dessus, pas sur l’alcool.' },
      { word: 'Entrepôt fiscal', text: 'Le lieu agréé où la bière peut se trouver sans que les accises soient déjà payées : le plus souvent la brasserie elle-même.' },
      { word: 'En suspension', text: 'La bière dans l’entrepôt fiscal. Les accises attendent encore.' },
      { word: 'Mise à la consommation', text: 'La bière qui sort de la suspension. C’est à ce moment que les accises deviennent dues.' },
      { word: 'Moût', text: 'Le liquide sucré de la cuve, avant l’ajout de la levure.' },
      { word: 'Lot', text: 'Une quantité avec un seul numéro. En cas de problème, ce numéro indique quelle bière et quels clients sont concernés.' },
      { word: 'e-DA', text: 'Le document électronique avec lequel la bière voyage en suspension vers un autre lieu agréé.' },
    ],
  },
  en: {
    subtitle: 'From a sack of malt to a pint, and what you record on the way.',
    steps: [
      { title: 'Fill in the lists', text: 'Once: your materials, suppliers, customers, formats and vessels.' },
      { title: 'Make recipes', text: 'Per beer: how much of each material goes into a hectolitre.' },
      { title: 'Record a delivery', text: 'When malt or hops arrive, you note the weight and the lot number on the sack. That way you can find out later what it went into.' },
      { title: 'Plan a brew, and brew', text: 'Three days before, you declare it to customs. On brew day you record what goes into the kettle, and after that a fermentation reading now and then.' },
      { title: 'Package', text: 'The beer goes into bottles or kegs and gets a lot number of its own. No excise is due yet: it is under suspension.' },
      { title: 'Release and sell', text: 'The beer leaves the tax warehouse, to a customer or to your own bar. From then on you owe excise on it.' },
      { title: 'Declare', text: 'Every week you add up what was released. gruitlog works out the amount; you file it by Thursday.' },
    ],
    wordsTitle: 'Words you will meet',
    words: [
      { word: 'Excise', text: 'The tax on beer. The stronger the beer, the higher.' },
      { word: 'Degrees Plato', text: 'How much sugar was in the beer before it fermented. Excise is calculated on this, not on the alcohol.' },
      { word: 'Tax warehouse', text: 'The authorised place where beer may be without excise having been paid: usually the brewery itself.' },
      { word: 'Under suspension', text: 'Beer in the tax warehouse. The excise still waits.' },
      { word: 'Release', text: 'Beer that leaves suspension. At that moment excise becomes due.' },
      { word: 'Wort', text: 'The sweet liquid from the kettle, before the yeast goes in.' },
      { word: 'Lot', text: 'A quantity with one number. If something is wrong, that number tells you which beer and which customers.' },
      { word: 'e-AD', text: 'The electronic document with which beer travels under suspension to another authorised place.' },
    ],
  },
}
