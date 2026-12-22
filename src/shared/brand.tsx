import { cn } from 'cn'
import { GRAIN, STEPS } from './mark.mjs'
import { PRODUCT_NAME } from './product'

export function Brand({ className }: { className?: string }) {
  return (
    <div className={cn('flex items-center gap-2 text-xl', className)}>
      <svg viewBox="0 0 24 24" fill="currentColor" fillRule="evenodd" className="size-[1em] shrink-0 text-amber-600 dark:text-amber-400" aria-hidden="true">
        {STEPS.map((step) => (
          <path key={step} transform={step} d={GRAIN} />
        ))}
      </svg>
      <span className="font-[Montserrat] font-bold tracking-tight">{PRODUCT_NAME.toLowerCase()}</span>
    </div>
  )
}
