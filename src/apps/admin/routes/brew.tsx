import { Link, useParams } from '@tanstack/react-router'
import { BrewView } from '@/register/brew-view'

export default function BrewPage() {
  const id = useParams({ strict: false }).id!
  return (
    <div className="max-w-3xl">
      <BrewView
        key={id}
        brewId={id}
        lotLink={(lotId, lotNo) => (
          <Link to="/lots/$id" params={{ id: lotId }} className="font-medium underline underline-offset-4">
            {lotNo}
          </Link>
        )}
      />
    </div>
  )
}
