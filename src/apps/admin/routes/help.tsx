import { Link } from '@tanstack/react-router'
import { useMessages } from '@/shared/i18n'
import { PageTitle } from '../components/page-title'
import { ADMIN_MESSAGES } from '../messages'
import { HELP_MESSAGES } from './help-messages'

// A brewery in seven steps, and the words you meet on the way.
export default function HelpPage() {
  const m = useMessages(HELP_MESSAGES)
  const a = useMessages(ADMIN_MESSAGES)
  return (
    <div className="flex max-w-3xl flex-col gap-8">
      <PageTitle title={a.nav.help} subtitle={m.subtitle} />
      <ol className="grid gap-5">
        {m.steps.map((s, i) => (
          <li key={s.title} className="flex gap-4">
            <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-amber-600 font-semibold text-white">{i + 1}</span>
            <div>
              <h2 className="font-medium">
                <Link to={LINKS[i] as '/'} className="underline underline-offset-4">
                  {s.title}
                </Link>
              </h2>
              <p className="text-muted-foreground">{s.text}</p>
            </div>
          </li>
        ))}
      </ol>
      <section>
        <h2 className="mb-3 font-medium">{m.wordsTitle}</h2>
        <dl className="grid gap-3">
          {m.words.map((w) => (
            <div key={w.word}>
              <dt className="font-medium">{w.word}</dt>
              <dd className="text-muted-foreground">{w.text}</dd>
            </div>
          ))}
        </dl>
      </section>
    </div>
  )
}
const LINKS = ['/lists/materials', '/recipes', '/materials', '/brews', '/lots', '/lots', '/reports']
