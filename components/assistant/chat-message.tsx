import type { UIMessage } from 'ai'
import type { JSX } from 'react'

import { AnswerText } from './answer-text'
import { ToolStep } from './tool-step'

interface ChatMessageProps {
  message: UIMessage
}

/** One turn: the question on the right, the answer and its lookups on the left. */
export function ChatMessage({ message }: ChatMessageProps): JSX.Element {
  if (message.role === 'user') {
    const text = message.parts
      .map(part => (part.type === 'text' ? part.text : ''))
      .join('\n')
      .trim()
    return (
      <div className="flex justify-end">
        <p className="bg-landing-lime text-landing-ink max-w-[80%] rounded-2xl rounded-br-md px-4 py-2.5 text-sm whitespace-pre-wrap">
          {text}
        </p>
      </div>
    )
  }
  return (
    <div className="flex max-w-3xl flex-col gap-2">
      {message.parts.map((part, index) => {
        if (part.type === 'text') return <AnswerText key={index} text={part.text} />
        if (part.type === 'dynamic-tool') {
          return (
            <ToolStep
              key={part.toolCallId}
              toolName={part.toolName}
              state={part.state}
              input={part.input}
              output={part.state === 'output-available' ? part.output : undefined}
              errorText={part.state === 'output-error' ? part.errorText : undefined}
            />
          )
        }
        return null
      })}
    </div>
  )
}
