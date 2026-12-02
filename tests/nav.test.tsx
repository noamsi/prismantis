import { expect, mock, test } from 'claude-code/testing'
import type { TestBody } from 'claude-code/testing'

import { replyNeighbours, withReply } from '../hooks/nav'

const reply = ($: Parameters<TestBody>[0], requestId: string, text: string) =>
  $.ui.mount({ plugin: 'prismantis', component: 'AssistantMessage' as const, requestId, props: { text, isFirstOfReply: true }, viewport: { columns: 120, rows: 40 }, surface: 'terminal' as const })

const labels = async (ui: Awaited<ReturnType<typeof reply>>) => (await ui.findAll({ type: 'Button' })).map(button => button.props.label)

const settle = async (clock?: { advance: (ms: number) => Promise<unknown> }) => {
  await clock?.advance(1)
  for (let i = 0; i < 200; i++) await Promise.resolve()
}

test('replyNeighbours names the reply before and after, counting a reply not yet recorded as the newest', async () => {
  expect(replyNeighbours(['a', 'b', 'c'], 'b')).toEqual({ prev: 'a', next: 'c' })
  expect(replyNeighbours(['a', 'b', 'c'], 'a')).toEqual({ prev: undefined, next: 'b' })
  expect(replyNeighbours(['a', 'b'], 'c')).toEqual({ prev: 'b', next: undefined })
  expect(replyNeighbours([], 'a')).toEqual({ prev: undefined, next: undefined })
  expect(withReply(['a'], 'a')).toEqual(['a'])
})

test('reply navigation is off by default', async ($, on) => {
  mock.env(on, {})
  const clock = mock.clock(on)
  on('session.start', () => ({ cwd: '/tmp' }))
  await $.session.start({ cwd: '/tmp', surface: 'terminal', isInteractive: true })
  await (await reply($, 'r1', 'First.\n\nMore.')).unmount()
  await settle(clock)
  const second = await reply($, 'r2', 'Second.\n\nMore.')
  expect(await labels(second)).not.toContain('◄ prev')
})

test('replyNav puts ◄ prev and next ► on replies that have one, and pressing one is handled without errors (the transcript scroll itself is the engine\'s, checked live)', { options: { replyNav: true } }, async ($, on) => {
  mock.env(on, {})
  const clock = mock.clock(on)
  on('session.start', () => ({ cwd: '/tmp' }))
  await $.session.start({ cwd: '/tmp', surface: 'terminal', isInteractive: true })
  const first = await reply($, 'r1', 'First reply.\n\nMore.')
  expect(await labels(first)).not.toContain('◄ prev')
  expect(await labels(first)).not.toContain('next ►')
  await first.unmount()
  await settle(clock)
  const second = await reply($, 'r2', 'Second reply.\n\nMore.')
  expect(await labels(second)).toContain('◄ prev')
  expect(await labels(second)).not.toContain('next ►')
  await second.press({ key: 'prevreply' })
  await settle(clock)
  await second.unmount()
  await settle(clock)
  const firstAgain = await reply($, 'r1', 'First reply.\n\nMore.')
  expect(await labels(firstAgain)).toContain('next ►')
  expect(await labels(firstAgain)).not.toContain('◄ prev')
  await firstAgain.press({ key: 'nextreply' })
  await settle(clock)
})
