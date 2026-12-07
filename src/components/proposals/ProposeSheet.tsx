import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Plus, X } from 'lucide-react'
import { useRef, useState, type FormEvent, type RefObject } from 'react'
import { AuthField } from '@/components/auth/AuthField'
import { FormErrorAlert, SubmitButton } from '@/components/auth/AuthFormParts'
import {
  proposeBook,
  proposeErrorMessage,
  proposeFormErrors,
  proposeSuccessMessage,
  type ProposeErrors,
  type ProposeField,
  type ProposeValues,
} from '@/components/proposals/propose-form'
import { Button } from '@/components/ui/button'
import { Sheet, SheetClose, SheetContent, SheetTitle } from '@/components/ui/sheet'
import { getSession, useSession } from '@/lib/session'
import { cn } from '@/lib/utils'

const FIELD_ORDER: readonly ProposeField[] = ['title', 'author', 'coverUrl']

interface ProposeButtonProps {
  onClick: () => void
  label?: string
  className?: string
}

export function ProposeButton({ onClick, label = 'Proponer', className }: ProposeButtonProps) {
  return (
    <Button onClick={onClick} className={cn('h-13 gap-2 rounded-full px-6 text-base font-medium focus-visible:ring-ring', className)}>
      <Plus aria-hidden="true" className="size-5.5" strokeWidth={1.6} />
      {label}
    </Button>
  )
}

interface ProposeSheetProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onProposed: (message: string) => void
}

export function ProposeSheet({ open, onOpenChange, onProposed }: ProposeSheetProps) {
  const titleInput = useRef<HTMLInputElement | null>(null)
  // Radix returns focus only to its own Trigger; the sheet opens from two different buttons, so remember the opener.
  const opener = useRef<HTMLElement | null>(null)
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="bottom"
        showCloseButton={false}
        aria-describedby={undefined}
        onOpenAutoFocus={(event) => {
          event.preventDefault()
          opener.current = document.activeElement instanceof HTMLElement ? document.activeElement : null
          titleInput.current?.focus()
        }}
        onCloseAutoFocus={(event) => {
          if (opener.current?.isConnected) {
            event.preventDefault()
            opener.current.focus()
          }
          opener.current = null
        }}
        className="mx-auto max-h-[85svh] w-full max-w-app gap-0 overflow-y-auto rounded-t-2xl border-t-0 px-6 pt-4 pb-[calc(1.5rem+env(safe-area-inset-bottom))]"
      >
        <div className="flex items-center justify-between">
          <SheetTitle className="text-xl font-medium">Proponer un libro</SheetTitle>
          <SheetClose asChild>
            <button
              type="button"
              aria-label="Cerrar"
              className="-mr-3 grid size-11 place-items-center rounded-full outline-none focus-visible:ring-3 focus-visible:ring-ring"
            >
              <X aria-hidden="true" className="size-5.5" strokeWidth={1.6} />
            </button>
          </SheetClose>
        </div>
        {/* Mounted only while open, so every opening starts with an empty form. */}
        <ProposeForm
          titleInput={titleInput}
          onProposed={(message) => {
            onOpenChange(false)
            onProposed(message)
          }}
        />
      </SheetContent>
    </Sheet>
  )
}

interface ProposeFormProps {
  titleInput: RefObject<HTMLInputElement | null>
  onProposed: (message: string) => void
}

function ProposeForm({ titleInput, onProposed }: ProposeFormProps) {
  const isAdmin = useSession()?.user.is_admin ?? false
  const queryClient = useQueryClient()
  const [values, setValues] = useState<ProposeValues>({ title: '', author: '', coverUrl: '' })
  const [errors, setErrors] = useState<ProposeErrors>({})
  const inputs = useRef<Partial<Record<ProposeField, HTMLInputElement | null>>>({})

  const mutation = useMutation({
    mutationFn: (submitted: ProposeValues) => proposeBook(getSession()?.token, submitted, { withCover: isAdmin }),
    onSuccess: (result) => {
      void queryClient.invalidateQueries({ queryKey: ['library', 'reading_proposal'] })
      onProposed(proposeSuccessMessage(result))
    },
  })

  function setValue(field: ProposeField, value: string) {
    setValues((current) => ({ ...current, [field]: value }))
    setErrors((current) => (current[field] ? { ...current, [field]: undefined } : current))
  }

  function inputRef(field: ProposeField) {
    return (element: HTMLInputElement | null) => {
      inputs.current[field] = element
      if (field === 'title') titleInput.current = element
    }
  }

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (mutation.isPending) return
    mutation.reset()
    const found = proposeFormErrors(values, { withCover: isAdmin })
    setErrors(found)
    const firstInvalid = FIELD_ORDER.find((field) => found[field])
    if (firstInvalid) {
      inputs.current[firstInvalid]?.focus()
      return
    }
    mutation.mutate(values)
  }

  return (
    <form noValidate onSubmit={onSubmit} className="mt-4 flex flex-col gap-4">
      <FormErrorAlert message={mutation.isError ? proposeErrorMessage(mutation.error) : null} />
      <AuthField
        id="propose-title"
        label="Nombre del libro"
        type="text"
        autoComplete="off"
        maxLength={200}
        value={values.title}
        onChange={(event) => setValue('title', event.target.value)}
        error={errors.title}
        ref={inputRef('title')}
      />
      <AuthField
        id="propose-author"
        label="Autor/a"
        type="text"
        autoComplete="off"
        maxLength={200}
        value={values.author}
        onChange={(event) => setValue('author', event.target.value)}
        error={errors.author}
        ref={inputRef('author')}
      />
      {isAdmin ? (
        <AuthField
          id="propose-cover"
          label="Tapa (dirección https)"
          hint="Opcional. La dirección https de la imagen."
          type="url"
          inputMode="url"
          autoComplete="off"
          maxLength={2000}
          value={values.coverUrl}
          onChange={(event) => setValue('coverUrl', event.target.value)}
          error={errors.coverUrl}
          ref={inputRef('coverUrl')}
        />
      ) : null}
      <SubmitButton pending={mutation.isPending}>{mutation.isPending ? 'Proponiendo' : 'Proponer'}</SubmitButton>
    </form>
  )
}
