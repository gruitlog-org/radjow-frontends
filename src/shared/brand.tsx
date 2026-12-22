import { cn } from 'cn'
import { Footprints } from 'lucide-react'
import { PRODUCT_NAME } from './product'

export function Brand({ className }: { className?: string }) {
  return (
    <div className={cn('flex items-center gap-2 text-xl', className)}>
      <Footprints className="size-[1em] shrink-0 text-amber-600 dark:text-amber-400" aria-hidden="true" />
      <span className="font-[Montserrat] font-bold tracking-tight">{PRODUCT_NAME.toLowerCase()}</span>
    </div>
  )
}
