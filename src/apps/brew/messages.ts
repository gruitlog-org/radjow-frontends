import type { Messages } from '@/shared/i18n'

const nl = {
  title: 'Brouwzaal',
  tasks: { delivery: 'Levering', brews: 'Brouwdag', reading: 'Gisting', packaging: 'Afvullen', outgoing: 'Uitslag' },
  back: 'Terug',
  today: 'Te doen in de brouwzaal',
  newBrew: 'Nieuw brouwsel',
  whichBrew: 'Van welk brouwsel?',
  noOpenBrews: 'Er is geen brouwsel bezig.',
  first: 'Maak eerst je brouwerij aan in de console.',
  console: 'Naar de console',
  signOut: 'Afmelden',
}
export const BREW_MESSAGES: Messages<typeof nl> = {
  nl,
  fr: {
    title: 'Salle de brassage',
    tasks: { delivery: 'Livraison', brews: 'Jour de brassage', reading: 'Fermentation', packaging: 'Conditionnement', outgoing: 'Sortie' },
    back: 'Retour',
    today: 'À faire en salle de brassage',
    newBrew: 'Nouveau brassin',
    whichBrew: 'De quel brassin ?',
    noOpenBrews: 'Aucun brassin en cours.',
    first: 'Créez d’abord votre brasserie dans la console.',
    console: 'Vers la console',
    signOut: 'Se déconnecter',
  },
  en: {
    title: 'Brewhouse',
    tasks: { delivery: 'Delivery', brews: 'Brew day', reading: 'Fermentation', packaging: 'Packaging', outgoing: 'Release' },
    back: 'Back',
    today: 'To do in the brewhouse',
    newBrew: 'New brew',
    whichBrew: 'Of which brew?',
    noOpenBrews: 'No brew is under way.',
    first: 'Create your brewery in the console first.',
    console: 'Go to the console',
    signOut: 'Sign out',
  },
}
