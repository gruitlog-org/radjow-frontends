import { Factory } from 'lucide-react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { useMessages } from '@/shared/i18n'
import { ADMIN_MESSAGES } from '../messages'
import { BreweryForm } from './brewery-form'

// A fresh installation: ask for its brewery right here.
export function FirstBrewery() {
  const m = useMessages(ADMIN_MESSAGES)
  return (
    <Card className="mx-auto mt-10 max-w-md" data-testid="first-brewery">
      <CardHeader>
        <Factory className="mb-2 size-6" aria-hidden="true" />
        <CardTitle>{m.firstTitle}</CardTitle>
        <CardDescription>{m.firstText}</CardDescription>
      </CardHeader>
      <CardContent>
        <BreweryForm />
      </CardContent>
    </Card>
  )
}
