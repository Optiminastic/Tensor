import { Fragment, type JSX, type ReactNode } from 'react'

interface AnswerTextProps {
  text: string
}

/** **bold** spans inside one line. */
function inline(line: string): ReactNode[] {
  return line.split(/(\*\*[^*]+\*\*)/g).map((piece, index) =>
    piece.startsWith('**') && piece.endsWith('**') && piece.length > 4 ? (
      <strong key={index} className="font-semibold">
        {piece.slice(2, -2)}
      </strong>
    ) : (
      <Fragment key={index}>{piece.replaceAll('`', '')}</Fragment>
    ),
  )
}

interface Block {
  kind: 'list' | 'para'
  lines: string[]
}

function blocks(text: string): Block[] {
  const out: Block[] = []
  for (const raw of text.split('\n')) {
    const line = raw.trimEnd()
    const item = /^\s*[-*•]\s+(.*)$/.exec(line) ?? /^\s*\d+[.)]\s+(.*)$/.exec(line)
    const kind = item ? 'list' : 'para'
    const content = item ? item[1] : line.replace(/^#+\s*/, '')
    if (!content.trim()) {
      out.push({ kind: 'para', lines: [] })
      continue
    }
    const last = out.at(-1)
    if (last && last.kind === kind && last.lines.length > 0) last.lines.push(content)
    else out.push({ kind, lines: [content] })
  }
  return out.filter(block => block.lines.length > 0)
}

/**
 * The assistant's written answer. Claude writes light markdown - short lists
 * and bold - so those two are drawn and the rest is plain text. No markdown
 * library: this is all the answers use.
 */
export function AnswerText({ text }: AnswerTextProps): JSX.Element {
  return (
    <div className="flex flex-col gap-2 text-sm leading-relaxed text-pretty">
      {blocks(text).map((block, index) =>
        block.kind === 'list' ? (
          <ul key={index} className="flex list-disc flex-col gap-1 pl-5">
            {block.lines.map((line, i) => (
              <li key={i}>{inline(line)}</li>
            ))}
          </ul>
        ) : (
          <p key={index}>
            {block.lines.map((line, i) => (
              <Fragment key={i}>
                {i > 0 ? <br /> : null}
                {inline(line)}
              </Fragment>
            ))}
          </p>
        ),
      )}
    </div>
  )
}
