import { useState, type ReactNode } from 'react'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'

export function ActionDialog({ title, open, onClose, children }: { title: string; open: boolean; onClose: () => void; children: ReactNode }) {
  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent className="max-h-[90svh] overflow-y-auto sm:max-w-lg" aria-describedby={undefined}>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
        </DialogHeader>
        {children}
      </DialogContent>
    </Dialog>
  )
}

// A button that opens a form; the form says when it is done.
export function ActionButton({ label, icon, variant = 'default', onDone, children }: { label: string; icon?: ReactNode; variant?: 'default' | 'outline'; onDone: (notice: string) => void; children: (done: (notice: string) => void) => ReactNode }) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <Button variant={variant} onClick={() => setOpen(true)}>
        {icon}
        {label}
      </Button>
      <ActionDialog title={label} open={open} onClose={() => setOpen(false)}>
        {children((notice) => {
          setOpen(false)
          onDone(notice)
        })}
      </ActionDialog>
    </>
  )
}
