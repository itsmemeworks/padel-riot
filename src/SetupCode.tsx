import { tr } from './language'
import type { ChangeEvent, FocusEvent, RefObject } from 'react'
import { Eye, EyeOff } from 'lucide-react'

// Soft wrapping keeps every group visible on a phone and the clipboard value on one line.
export function SetupCode({
  code,
  visible,
  reveal,
  input,
  edit,
  invalid,
}: {
  code: string
  visible: boolean
  reveal: (show: boolean) => void
  input?: RefObject<HTMLTextAreaElement | null>
  edit?: (value: string) => void
  invalid?: boolean
}) {
  const field = {
    id: edit ? 'install-code' : 'private-code',
    autoComplete: 'off',
    spellCheck: false,
    autoCapitalize: 'none',
    readOnly: !edit,
    required: !!edit,
    'aria-invalid': edit ? invalid : undefined,
    'aria-describedby': edit ? (invalid ? 'code-mismatch code-note' : 'code-note') : undefined,
    placeholder: edit ? tr('Paste it here') : undefined,
    maxLength: 128,
    value: code,
    onChange: edit
      ? (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
          edit(e.target.value.replace(/[\r\n]/g, ''))
      : undefined,
    onFocus: edit
      ? undefined
      : (e: FocusEvent<HTMLInputElement | HTMLTextAreaElement>) => e.target.select(),
  }
  return (
    <div className="setup-code">
      <label htmlFor={field.id}>{edit ? tr('Setup code') : tr('Your private setup code')}</label>
      <div className="setup-code-box">
        {visible ? (
          <textarea
            {...field}
            ref={input}
            rows={Math.max(2, Math.ceil(code.length / 15))}
            wrap="soft"
            onKeyDown={(e) => {
              if (edit && e.key === 'Enter' && !e.nativeEvent.isComposing) {
                e.preventDefault()
                e.currentTarget.form?.requestSubmit()
              }
            }}
          />
        ) : (
          <input {...field} type="password" />
        )}
        <button
          type="button"
          onClick={() => reveal(!visible)}
          aria-label={
            edit
              ? visible
                ? tr('Hide it')
                : tr('Show it')
              : visible
                ? tr('Hide code')
                : tr('Show code')
          }
        >
          {visible ? <EyeOff size={20} /> : <Eye size={20} />}
        </button>
      </div>
    </div>
  )
}
