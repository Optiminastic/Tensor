/** Where the Tensor Assistant lives: a new chat, and one chat by id. */
export const ASSISTANT_HOME = '/dashboard/assistant'

export function assistantChatPath(id: string): string {
  return `${ASSISTANT_HOME}/${id}`
}
