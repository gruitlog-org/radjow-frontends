import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Brand } from '@/shared/brand'
import { useMessages } from '@/shared/i18n'
import { LanguagePicker } from '@/shared/i18n/language-picker'
import { LOGIN_PROMPT_MESSAGES } from './messages'

// What gruitlog-bff answers (401) at any screen's address without a session:
// the address in the browser is the one to come back to.
export default function App() {
  const m = useMessages(LOGIN_PROMPT_MESSAGES)
  const { pathname, search } = window.location
  return (
    <main className="flex min-h-svh flex-col items-center justify-center gap-8 p-6">
      <Brand className="text-3xl" />
      <Card className="w-full max-w-sm">
        <CardHeader className="text-center">
          <CardTitle className="text-xl">{m.title}</CardTitle>
          <CardDescription>{m.text}</CardDescription>
        </CardHeader>
        <CardContent>
          <Button asChild className="w-full" size="lg">
            <a href={`/login?returnTo=${encodeURIComponent(pathname + search)}`}>{m.signIn}</a>
          </Button>
        </CardContent>
      </Card>
      <LanguagePicker />
    </main>
  )
}
