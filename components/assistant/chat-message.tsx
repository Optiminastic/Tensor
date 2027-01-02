import type { UIMessage } from 'ai'
import type { JSX } from 'react'

import { AnswerText } from './answer-text'
import { ProposalCard } from './proposal-card'
import { ToolStep } from './tool-step'

/** Steps that propose a build and carry a Generate 3MF button. */
const PROPOSING_TOOLS = new Set([
  'prepare_model_file',
  'prepare_custom_model_file',
  'prepare_photo_prints',
])

interface ChatMessageProps {
  message: UIMessage
  conversationId: string | null
}

/** One turn: the question on the right, the answer and its lookups on the left. */
export function ChatMessage({ message, conversationId }: ChatMessageProps): JSX.Element {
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
          const output = part.state === 'output-available' ? part.output : undefined
          return (
            <div key={part.toolCallId} className="flex flex-col gap-2">
              <ToolStep
                toolName={part.toolName}
                state={part.state}
                input={part.input}
                output={output}
                errorText={part.state === 'output-error' ? part.errorText : undefined}
              />
              {PROPOSING_TOOLS.has(part.toolName) && output !== undefined ? (
                <ProposalCard
                  conversationId={conversationId}
                  toolName={part.toolName}
                  toolCallId={part.toolCallId}
                  output={output}
                />
              ) : null}
            </div>
          )
        }
        return null
      })}
    </div>
  )
}
