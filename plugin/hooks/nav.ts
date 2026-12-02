export type ReplyNeighbours = { prev?: string; next?: string }

const KEPT_REPLIES = 500

export const withReply = (ids: readonly string[], id: string): string[] =>
  ids.includes(id) ? [...ids] : [...ids, id].slice(-KEPT_REPLIES)

export const replyNeighbours = (ids: readonly string[], id: string): ReplyNeighbours => {
  const known = withReply(ids, id)
  const at = known.indexOf(id)
  return { prev: known[at - 1], next: known[at + 1] }
}
