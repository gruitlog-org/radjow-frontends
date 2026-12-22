import type { Messages } from '@/shared/i18n'

const nl = {
  title: 'Aanmelden',
  text: 'Meld je aan om bij de gegevens van je brouwerij te kunnen.',
  signIn: 'Aanmelden',
}
export const LOGIN_PROMPT_MESSAGES: Messages<typeof nl> = {
  nl,
  fr: { title: 'Connexion', text: 'Connectez-vous pour accéder aux données de votre brasserie.', signIn: 'Se connecter' },
  en: { title: 'Sign in', text: 'Sign in to get to your brewery’s data.', signIn: 'Sign in' },
}
