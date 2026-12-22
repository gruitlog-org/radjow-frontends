import type { Messages } from './i18n'

const nl = {
  loadFailed: 'De gegevens konden niet geladen worden',
  retry: 'Opnieuw proberen',
  noMembershipTitle: 'Nog geen toegang',
  noMembershipText: (email: string) => `Je bent aangemeld als ${email}, maar dat adres hoort bij geen brouwerij op deze installatie.`,
  noMembershipHint: 'Vraag een beheerder van de brouwerij om je met dit e-mailadres uit te nodigen, of meld je aan met een ander adres.',
  signOut: 'Afmelden',
}
export const GATE_MESSAGES: Messages<typeof nl> = {
  nl,
  fr: {
    loadFailed: 'Les données n’ont pas pu être chargées',
    retry: 'Réessayer',
    noMembershipTitle: 'Pas encore d’accès',
    noMembershipText: (email) => `Vous êtes connecté avec ${email}, mais cette adresse n’est liée à aucune brasserie sur cette installation.`,
    noMembershipHint: 'Demandez à un administrateur de la brasserie de vous inviter avec cette adresse, ou connectez-vous avec une autre adresse.',
    signOut: 'Se déconnecter',
  },
  en: {
    loadFailed: 'The data could not be loaded',
    retry: 'Try again',
    noMembershipTitle: 'No access yet',
    noMembershipText: (email) => `You are signed in as ${email}, but that address belongs to no brewery on this installation.`,
    noMembershipHint: 'Ask an administrator of the brewery to invite you with this email address, or sign in with another one.',
    signOut: 'Sign out',
  },
}
