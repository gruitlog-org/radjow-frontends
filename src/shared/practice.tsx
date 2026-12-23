import { useState } from 'react'
import { orgRequest } from './api'
import { useMessages, type Messages } from './i18n'
import { useOrg } from './org-context'

// A new brewery practises first: everything works, nothing counts, and it can
// all be wiped until it starts for real (radjow-backend src/practice).
const nl = {
  stamp: 'OEFENING',
  banner: 'Je bent aan het oefenen: probeer gerust alles, het telt nog niet.',
  more: 'Opnieuw beginnen of echt starten',
  copy: 'Dit is een oefenkopie: probeer gerust alles. Je echte register verandert niet.',
  back: 'Terug naar je echte brouwerij',
  filedTitle: 'Heb je dit echt ingediend bij de douane?',
  filedNo: 'Nee, ik oefen',
  filedYes: 'Ja, echt ingediend',
  filedText: 'Dan telt je register vanaf nu echt. Alles wat erin staat, blijft staan en kan niet meer gewist worden. Andere aangiften die je bij het oefenen als ingediend aanduidde, vervallen.',
  filedAdmin: 'Je bent aan het oefenen. Is dit echt ingediend? Laat dan eerst een beheerder echt starten.',
}
type Texts = typeof nl
const fr: Texts = {
  stamp: 'EXERCICE',
  banner: 'Vous vous exercez : essayez tout, rien ne compte encore.',
  more: 'Recommencer ou démarrer pour de bon',
  copy: 'Ceci est une copie d’exercice : essayez tout. Votre vrai registre ne change pas.',
  back: 'Retour à votre vraie brasserie',
  filedTitle: 'L’avez-vous vraiment introduite à la douane ?',
  filedNo: 'Non, je m’exerce',
  filedYes: 'Oui, vraiment introduite',
  filedText: 'Votre registre compte alors dès maintenant. Tout ce qu’il contient reste et ne peut plus être effacé. Les autres déclarations que vous aviez indiquées comme introduites pendant l’exercice sont supprimées.',
  filedAdmin: 'Vous vous exercez. Est-ce vraiment introduit ? Demandez d’abord à un administrateur de démarrer pour de bon.',
}
const en: Texts = {
  stamp: 'PRACTICE',
  banner: 'You are practising: try anything you like, nothing counts yet.',
  more: 'Start over or start for real',
  copy: 'This is a practice copy: try anything you like. Your real register does not change.',
  back: 'Back to your real brewery',
  filedTitle: 'Did you really file this with customs?',
  filedNo: 'No, I am practising',
  filedYes: 'Yes, really filed',
  filedText: 'Then your register counts from now on. Everything in it stays and can no longer be wiped. Other returns and declarations you marked as filed while practising are dropped.',
  filedAdmin: 'You are practising. Was this really filed? Then have an admin start for real first.',
}
export const PRACTICE_MESSAGES: Messages<Texts> = { nl, fr, en }

export const resetPractice = (org: string, keep: 'lists' | 'nothing') => orgRequest(org, 'practice/reset', 'POST', { keep })
export const getCopy = (org: string) => orgRequest<{ id: string | null; madeAt?: string }>(org, 'practice/copy')
export const makeCopy = (org: string, keep: 'all' | 'lists') => orgRequest<{ id: string }>(org, 'practice/copy', 'POST', { keep })
export const dropCopy = (org: string) => orgRequest(org, 'practice/copy', 'DELETE')
export const startForReal = (org: string, start: { keep: 'all' | 'lists'; brewNumber?: number; filed?: string }) => orgRequest(org, 'practice/start', 'POST', start)

// On every screen, and across every printed page: an exercise must not be
// taken for the real thing.
export function PracticeBanner() {
  const m = useMessages(PRACTICE_MESSAGES)
  const { currentOrg, orgs, setCurrentOrgId } = useOrg()
  if (!currentOrg?.practising) return null
  const real = orgs.find((o) => o.id === currentOrg.copyOf)
  return (
    <>
      <p role="note" data-testid="practice-banner" className="mb-4 rounded-lg border border-sky-600/40 bg-sky-500/10 px-3 py-2 text-sm print:hidden">
        {currentOrg.copyOf ? m.copy : m.banner}{' '}
        {real && (
          <button type="button" className="font-medium underline underline-offset-4" onClick={() => setCurrentOrgId(real.id)}>
            {m.back}
          </button>
        )}
        {!currentOrg.copyOf && currentOrg.role === 'admin' && (
          <a href="/console/settings/practice" className="font-medium underline underline-offset-4">
            {m.more}
          </a>
        )}
      </p>
      <div aria-hidden="true" data-testid="practice-stamp" className="pointer-events-none fixed inset-0 z-50 hidden items-center justify-center print:flex">
        <span className="-rotate-30 text-[7rem] font-bold tracking-widest text-black opacity-15">{m.stamp}</span>
      </div>
    </>
  )
}

// What marking a paper as filed means while practising. `file` records it and
// answers its id; when it was real, the register is from then on.
export function useFiling() {
  const m = useMessages(PRACTICE_MESSAGES)
  const { currentOrg, reload } = useOrg()
  const [real, setReal] = useState(false)
  // Filed already, when only starting for real failed: not twice.
  const [filed, setFiled] = useState<string | null>(null)
  const { id, role } = currentOrg!
  // In a copy nothing is ever real.
  const practising = currentOrg!.practising && !currentOrg!.copyOf

  async function submit(file: () => Promise<string>) {
    const paper = filed ?? (await file())
    if (!practising || !real) return
    setFiled(paper)
    await startForReal(id, { keep: 'all', filed: paper })
    await reload()
  }
  const question = !practising ? null : role !== 'admin' ? (
    <p className="text-sm text-muted-foreground">{m.filedAdmin}</p>
  ) : (
    <fieldset className="grid gap-2 rounded-lg border p-3 text-sm" disabled={filed !== null}>
      <legend className="px-1 font-medium">{m.filedTitle}</legend>
      {[false, true].map((yes) => (
        <label key={String(yes)} className="flex items-center gap-2">
          <input type="radio" name="really-filed" className="size-4 accent-foreground" checked={real === yes} onChange={() => setReal(yes)} />
          {yes ? m.filedYes : m.filedNo}
        </label>
      ))}
      {real && <p>{m.filedText}</p>}
    </fieldset>
  )
  return { submit, question }
}
