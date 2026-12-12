'use client'

import { ArrowUp, Square } from 'lucide-react'
import { type FormEvent, type JSX, type KeyboardEvent, useState } from 'react'

import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'

interface ChatComposerProps {
  busy: boolean
  onSend: (text: string) => void
  onStop: () => void
}

/** The question box: Enter sends, Shift+Enter starts a new line. */
export function ChatComposer({ busy, onSend, onStop }: ChatComposerProps): JSX.Element {
  const [text, setText] = useState('')

  function submit(event?: FormEvent): void {
    event?.preventDefault()
    const question = text.trim()
    if (!question || busy) return
    onSend(question)
    setText('')
  }

  function onKeyDown(event: KeyboardEvent<HTMLTextAreaElement>): void {
    if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault()
      submit()
    }
  }

  return (
    <form onSubmit={submit} className="relative">
      <label htmlFor="assistant-question" className="sr-only">
        Ask Tensor
      </label>
      <Textarea
        id="assistant-question"
        rows={2}
        value={text}
        maxLength={4000}
        onChange={event => setText(event.target.value)}
        onKeyDown={onKeyDown}
        placeholder="Ask about an order, a job, a batch, the printers or this week's calls"
        className="min-h-[3.5rem] resize-none rounded-2xl pr-14"
      />
      {busy ? (
        <Button
          type="button"
          variant="secondary"
          onClick={onStop}
          aria-label="Stop the answer"
          className="absolute right-2.5 bottom-2.5 size-9 rounded-full p-0"
        >
          <Square className="size-3.5 fill-current" aria-hidden />
        </Button>
      ) : (
        <Button
          type="submit"
          disabled={!text.trim()}
          aria-label="Send question"
          className="absolute right-2.5 bottom-2.5 size-9 rounded-full p-0"
        >
          <ArrowUp className="size-4" aria-hidden />
        </Button>
      )}
    </form>
  )
}
