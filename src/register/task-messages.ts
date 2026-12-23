import type { Messages } from '@/shared/i18n'
import type { TaskKind } from './api'

// What waits, in words: what to do, and why it matters to someone who does
// not know the rules by heart.
interface Texts {
  title: string
  subtitle: string
  groups: { late: string; now: string; week: string; later: string }
  none: string
  toSettle: string
  tasks: Record<TaskKind, { title: (a: Record<string, string>) => string; why: string }>
}

const nl: Texts = {
  title: 'Te doen',
  subtitle: 'Een taak verdwijnt vanzelf als je ze uitvoert en boekt.',
  groups: { late: 'Te laat', now: 'Nu', week: 'Deze week', later: 'Later' },
  none: 'Er wacht niets op je.',
  toSettle: 'geen datum',
  tasks: {
    return: { title: (a) => `Accijnsaangifte ${a.week}: ${a.amount}`, why: 'Voor het bier dat die week uitgeslagen werd. In te dienen tegen donderdag van de week erna.' },
    declaration: { title: (a) => `Brouwaangifte maken voor ${a.brew}`, why: 'De douane moet het brouwsel ten laatste de derde dag vooraf kennen.' },
    declaration_send: { title: (a) => `Brouwaangifte ${a.number} indienen`, why: 'Ze is gemaakt, maar nog niet als ingediend aangeduid.' },
    brew_day: { title: (a) => `Brouwen: ${a.brew}`, why: 'Boek op de brouwdag wat er in de ketel gaat, van welk lot.' },
    material_short: { title: (a) => `${a.name} bestellen, nodig voor brouwsel ${a.number}`, why: 'Er is niets meer van in voorraad.' },
    reading: { title: (a) => `Gisting meten: ${a.brew}`, why: 'Meet tijdens de gisting ongeveer om de drie dagen.' },
    wort_missing: { title: (a) => `Wort invullen: ${a.brew}`, why: 'Het volume of de graden Plato ontbreken. Het werkregister vraagt ze.' },
    best_before: { title: (a) => `Houdbaar tot: ${a.name}, lot ${a.lotNo}`, why: 'Gebruik of verkoop het eerst, of boek het als vernietigd.' },
    taken_back: { title: (a) => `Regelen met de douane: aangifte ${a.reference}`, why: 'Er is iets teruggedraaid dat al aangegeven was. De aangifte zelf verandert niet.' },
    rate: { title: (a) => `Accijnstarief voor ${a.year} bevestigen`, why: 'Kleine zelfstandige brouwerijen betalen minder. Zonder bevestiging kan je geen aangifte als ingediend aanduiden.' },
    details: { title: () => 'Gegevens van de brouwerij aanvullen', why: 'Het adres en de nummers van je vergunning staan bovenaan de officiële documenten.' },
    backup: { title: () => 'Een back-up maken', why: 'Eén keer per maand. Bewaar het bestand op een andere plaats dan deze computer.' },
  },
}
const fr: Texts = {
  title: 'À faire',
  subtitle: 'Une tâche disparaît d’elle-même quand vous l’effectuez et l’enregistrez.',
  groups: { late: 'En retard', now: 'Maintenant', week: 'Cette semaine', later: 'Plus tard' },
  none: 'Rien ne vous attend.',
  toSettle: 'sans date',
  tasks: {
    return: { title: (a) => `Déclaration d’accises ${a.week} : ${a.amount}`, why: 'Pour la bière mise à la consommation cette semaine-là. À introduire pour le jeudi de la semaine suivante.' },
    declaration: { title: (a) => `Faire la déclaration de brassage pour ${a.brew}`, why: 'La douane doit connaître le brassin au plus tard le troisième jour qui précède.' },
    declaration_send: { title: (a) => `Introduire la déclaration de brassage ${a.number}`, why: 'Elle est faite, mais pas encore indiquée comme introduite.' },
    brew_day: { title: (a) => `Brasser : ${a.brew}`, why: 'Le jour du brassage, enregistrez ce qui va dans la cuve, et de quel lot.' },
    material_short: { title: (a) => `Commander ${a.name}, nécessaire pour le brassin ${a.number}`, why: 'Il n’y en a plus en stock.' },
    reading: { title: (a) => `Mesurer la fermentation : ${a.brew}`, why: 'Pendant la fermentation, mesurez environ tous les trois jours.' },
    wort_missing: { title: (a) => `Compléter le moût : ${a.brew}`, why: 'Le volume ou les degrés Plato manquent. Le registre de travail les demande.' },
    best_before: { title: (a) => `À consommer avant : ${a.name}, lot ${a.lotNo}`, why: 'Utilisez-le ou vendez-le en premier, ou enregistrez-le comme détruit.' },
    taken_back: { title: (a) => `À régler avec la douane : déclaration ${a.reference}`, why: 'Un enregistrement déjà déclaré a été annulé. La déclaration elle-même ne change pas.' },
    rate: { title: (a) => `Confirmer le taux d’accise pour ${a.year}`, why: 'Les petites brasseries indépendantes paient moins. Sans confirmation, vous ne pouvez pas indiquer une déclaration comme introduite.' },
    details: { title: () => 'Compléter les données de la brasserie', why: 'L’adresse et les numéros de votre autorisation figurent en tête des documents officiels.' },
    backup: { title: () => 'Faire une sauvegarde', why: 'Une fois par mois. Conservez le fichier ailleurs que sur cet ordinateur.' },
  },
}
const en: Texts = {
  title: 'To do',
  subtitle: 'A task goes away by itself once you do it and record it.',
  groups: { late: 'Overdue', now: 'Now', week: 'This week', later: 'Later' },
  none: 'Nothing is waiting for you.',
  toSettle: 'no date',
  tasks: {
    return: { title: (a) => `Excise return ${a.week}: ${a.amount}`, why: 'For the beer released that week. To be filed by Thursday of the week after.' },
    declaration: { title: (a) => `Make the brewing declaration for ${a.brew}`, why: 'Customs must know about the brew by the third day before.' },
    declaration_send: { title: (a) => `File brewing declaration ${a.number}`, why: 'It is made, but not marked as filed yet.' },
    brew_day: { title: (a) => `Brew: ${a.brew}`, why: 'On brew day, record what goes into the kettle and from which lot.' },
    material_short: { title: (a) => `Order ${a.name}, needed for brew ${a.number}`, why: 'There is none left in stock.' },
    reading: { title: (a) => `Measure the fermentation: ${a.brew}`, why: 'Measure about every three days while it ferments.' },
    wort_missing: { title: (a) => `Fill in the wort: ${a.brew}`, why: 'The volume or the degrees Plato are missing. The work register asks for them.' },
    best_before: { title: (a) => `Best before: ${a.name}, lot ${a.lotNo}`, why: 'Use or sell it first, or record it as destroyed.' },
    taken_back: { title: (a) => `Settle with customs: return ${a.reference}`, why: 'Something already declared was taken back. The return itself does not change.' },
    rate: { title: (a) => `Confirm the excise rate for ${a.year}`, why: 'Small independent breweries pay less. Without it you can’t mark a return as filed.' },
    details: { title: () => 'Complete the brewery’s details', why: 'The address and the numbers of your authorisation are at the top of the official documents.' },
    backup: { title: () => 'Make a backup', why: 'Once a month. Keep the file somewhere other than this computer.' },
  },
}
export const TASK_MESSAGES: Messages<Texts> = { nl, fr, en }
