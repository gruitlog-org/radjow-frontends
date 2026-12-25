import type { Locale, Messages } from '@/shared/i18n'
import type { Role } from '@/shared/api'
import { PRODUCT_NAME } from '@/shared/product'

// The invitation to pass on yourself (a message, a mail), next to the one
// gruitlog mails when that is set up (gruitlog-backend invite-mail.ts). In the brewery's language, and naming the address to
// sign in with: only that one gets in.
interface Copy {
  roles: Record<Role, string>
  invited: (brewery: string, role: string) => string
  signIn: (email: string) => string
}

const COPY: Messages<Copy> = {
  nl: {
    roles: { admin: 'beheerder', brewer: 'brouwer', viewer: 'lezer' },
    invited: (brewery, role) => `Je bent uitgenodigd bij ${brewery} op ${PRODUCT_NAME}, als ${role}.`,
    signIn: (email) => `Meld je aan met het e-mailadres ${email}:`,
  },
  fr: {
    roles: { admin: 'administrateur', brewer: 'brasseur', viewer: 'lecteur' },
    invited: (brewery, role) => `Vous êtes invité(e) à rejoindre ${brewery} sur ${PRODUCT_NAME}, comme ${role}.`,
    signIn: (email) => `Connectez-vous avec l’adresse e-mail ${email} :`,
  },
  en: {
    roles: { admin: 'an administrator', brewer: 'a brewer', viewer: 'a reader' },
    invited: (brewery, role) => `You have been invited to ${brewery} on ${PRODUCT_NAME}, as ${role}.`,
    signIn: (email) => `Sign in with the email address ${email}:`,
  },
}

export function inviteText(p: { brewery: string; role: Role; email: string; url: string; locale: Locale }): string {
  const copy = COPY[p.locale]
  return `${copy.invited(p.brewery, copy.roles[p.role])}\n\n${copy.signIn(p.email)}\n${p.url}`
}
