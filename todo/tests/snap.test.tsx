import { expect, test } from 'claude-code/testing'
import type { On } from 'claude-code'

import { takesFractions } from '../hooks/snap'
import { newTask, start, tap, world } from './helpers'

const engineIs = (on: On, version: string) => on('session.version', () => ({ value: { version, base: version } }) as never)

const drawnWith = async ($: Parameters<typeof start>[0], on: On, version: string) => {
  const w = world(on)
  engineIs(on, version)
  const ui = await start($, w)
  await newTask(ui, 'first task')
  await tap(ui, 'project-chip', 2, 0, 12)
  const menu = await ui.find({ key: 'menu-box-project-projects' })
  const underlay = await ui.find({ key: 'underlay' })
  const tops = (await ui.findAll({ type: 'Box' })).map(box => box.props.top).filter((top): top is number => typeof top === 'number')
  await ui.unmount()
  return { menu: menu?.props as { top: number; paddingTop?: number } | undefined, underlay: underlay?.props.props as { isSnapped?: boolean } | undefined, tops }
}

test('fractional positions are taken from engine 2.1.332 on', () => {
  expect(takesFractions('2.1.330')).toBe(false)
  expect(takesFractions('2.1.331')).toBe(false)
  expect(takesFractions('2.1.332')).toBe(true)
  expect(takesFractions('2.2.0')).toBe(true)
  expect(takesFractions('3.0.1-dev.20260920')).toBe(true)
  expect(takesFractions('2.0.999')).toBe(false)
  expect(takesFractions('unknown')).toBe(false)
})

test('an engine before 2.1.332 gets whole cell positions: the project menu still opens and the pane is drawn', async ($, on) => {
  const drawn = await drawnWith($, on, '2.1.330')
  expect(drawn.menu).toBeDefined()
  expect(drawn.tops.length).toBeGreaterThan(0)
  for (const top of drawn.tops) expect(Number.isInteger(top)).toBe(true)
  expect(drawn.menu?.paddingTop).toBeGreaterThan(0)
  expect(drawn.underlay?.isSnapped).toBe(true)
})

test('a newer engine keeps the fractional positions', async ($, on) => {
  const drawn = await drawnWith($, on, '2.1.332')
  expect(drawn.menu).toBeDefined()
  expect(Number.isInteger(drawn.menu?.top)).toBe(false)
  expect(drawn.menu?.paddingTop).toBeUndefined()
  expect(drawn.underlay?.isSnapped).toBeUndefined()
})
