const TOKENS = {
  pad: { xs: '6px', sm: '8px', md: '12px', lg: '16px', xl: '24px' },
  gap: { xs: '8px', sm: '12px', md: '16px', lg: '28px', xl: '40px' },
  radius: '8px', control: '28px',
  fontSize: { caption: '12px', footnote: '13px', body: '14px', heading: '15px', title: '22px' },
  leading: { caption: '17px', footnote: '17px', body: '20px', heading: '20px', title: '28px' },
  weight: { regular: 400, medium: 500, semibold: 580, bold: 600 },
}
const THEMES = {
  light: { text: '#141413', inactive: '#5e5d59', subtle: '#87867f', promptBorder: '#00000026', promptBorderShimmer: '#00000014', success: '#2f7a3f', error: '#c0392b', warning: '#a86a00', suggestion: '#2a6bd6', userMessageBackground: '#ffffff', ghost: '#0000000d', field: '#ffffff80', fieldRing: '#00000026', secondary: '#0000000d', primary: '#141413', onPrimary: '#ffffff', page: '#ffffff' },
  dark: { text: '#f5f4ef', inactive: '#b0aea5', subtle: '#87867f', promptBorder: '#ffffff26', promptBorderShimmer: '#ffffff14', success: '#6cc17d', error: '#f28b82', warning: '#e0b25c', suggestion: '#7aa7f5', userMessageBackground: '#191919', ghost: '#ffffff1a', field: '#ffffff0d', fieldRing: '#ffffff26', secondary: '#ffffff1a', primary: '#f5f4ef', onPrimary: '#141413', page: '#262624' },
}
let theme = THEMES.light
const HEX = /^#(?:[0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/i
const colorOf = c => (theme[c] !== undefined ? theme[c] : HEX.test(c) ? c : 'currentColor')
const STEPS = new Set(['xs', 'sm', 'md', 'lg', 'xl'])
const CELLS = { across: { xs: 1, sm: 1, md: 2, lg: 3, xl: 4 }, down: { xs: 0, sm: 0, md: 1, lg: 1, xl: 2 } }
const num = v => (typeof v === 'number' && Number.isFinite(v) ? v : undefined)
const space = (p, key, axis, kind) => {
  const step = typeof p[key] === 'string' && STEPS.has(p[key]) ? p[key] : undefined
  if (step !== undefined && p.mono !== true) return TOKENS[kind][step]
  const n = step === undefined ? num(p[key]) : CELLS[axis][step]
  if (n === undefined) return undefined
  return axis === 'across' ? `${n}ch` : `calc(${n} * var(--engine-row-unit,.5lh))`
}
const size = (p, key, unit) => (num(p[key]) !== undefined ? `${p[key]}${unit}` : typeof p[key] === 'string' && /^\d+(?:\.\d+)?%$/.test(p[key]) ? p[key] : undefined)
const sides = (p, name) => {
  const n = (suffix, axis) => space(p, `${name}${suffix}`, axis, name === 'margin' ? 'gap' : 'pad')
  const all = n('', 'down')
  return [
    all === undefined ? undefined : `${name}:${all} ${n('', 'across')}`,
    [`${name}-top`, n('Top', 'down') ?? n('Y', 'down')], [`${name}-bottom`, n('Bottom', 'down') ?? n('Y', 'down')],
    [`${name}-left`, n('Left', 'across') ?? n('X', 'across')], [`${name}-right`, n('Right', 'across') ?? n('X', 'across')],
  ].map(d => (Array.isArray(d) ? (d[1] === undefined ? undefined : `${d[0]}:${d[1]}`) : d))
}
const boxCss = (p, hasFloatingChild = false) => {
  const bordered = typeof p.borderStyle === 'string' && p.borderStyle !== ''
  const g = (k, axis) => space(p, k, axis, 'gap')
  const bg = p.backgroundColor === undefined ? undefined : colorOf(p.backgroundColor)
  const border = bordered ? [`border:1px solid ${theme.promptBorderShimmer}`, p.borderStyle === 'round' ? `border-radius:calc(${TOKENS.radius} + .25rem)` : `border-radius:${TOKENS.radius}`, p.borderColor === undefined ? undefined : `border-color:${colorOf(p.borderColor)}`] : []
  return ['display:flex', 'box-sizing:border-box', `flex-direction:${p.flexDirection ?? 'row'}`,
    p.position === 'absolute' ? 'position:absolute' : p.position === 'relative' || hasFloatingChild ? 'position:relative' : undefined,
    p.position === 'absolute' && num(p.top) !== undefined ? `top:${p.top}lh` : undefined, p.position === 'absolute' && num(p.bottom) !== undefined ? `bottom:${p.bottom}lh` : undefined,
    p.position === 'absolute' && num(p.left) !== undefined ? `left:${p.left}ch` : undefined, p.position === 'absolute' && num(p.right) !== undefined ? `right:${p.right}ch` : undefined,
    num(p.flexGrow) === undefined ? undefined : `flex-grow:${p.flexGrow}`, num(p.flexShrink) === undefined ? undefined : `flex-shrink:${p.flexShrink}`,
    p.flexWrap && `flex-wrap:${p.flexWrap}`, p.alignItems && `align-items:${p.alignItems}`, p.alignSelf && `align-self:${p.alignSelf}`, p.justifyContent && `justify-content:${p.justifyContent}`,
    g('gap', 'down') === undefined ? undefined : `gap:${g('gap', 'down')} ${g('gap', 'across')}`,
    g('columnGap', 'across') && `column-gap:${g('columnGap', 'across')}`, g('rowGap', 'down') && `row-gap:${g('rowGap', 'down')}`,
    size(p, 'width', 'ch') && `width:${size(p, 'width', 'ch')}`, size(p, 'height', 'lh') && `height:${size(p, 'height', 'lh')}`,
    size(p, 'minWidth', 'ch') && `min-width:${size(p, 'minWidth', 'ch')}`, size(p, 'minHeight', 'lh') && `min-height:${size(p, 'minHeight', 'lh')}`,
    ...sides(p, 'margin'), bordered ? `padding:${TOKENS.pad.md} ${TOKENS.pad.lg}` : undefined, ...sides(p, 'padding'), ...border,
    bg && bg !== 'currentColor' ? `background-color:${bg}` : undefined, p.overflow && `overflow:${p.overflow}`, p.display === 'none' ? 'display:none' : undefined,
  ].filter(Boolean).join(';')
}
const textCss = (p, inText) => {
  const weight = p.weight ?? (p.bold === true ? 'semibold' : undefined)
  const color = p.dimColor === true ? (p.color === undefined ? theme.inactive : `color-mix(in srgb,${colorOf(p.color)} 60%,transparent)`) : p.color === undefined ? undefined : colorOf(p.color)
  const deco = [p.underline === true ? 'underline' : '', p.strikethrough === true ? 'line-through' : ''].filter(Boolean).join(' ')
  const wraps = p.wrap === undefined || p.wrap === 'wrap'
  const flow = wraps ? ['white-space:pre-wrap', 'overflow-wrap:anywhere'] : ['display:inline-block', 'max-width:100%', 'white-space:pre', 'overflow:hidden', 'text-overflow:ellipsis', 'min-width:0']
  return [color && `color:${color}`, p.backgroundColor && `background-color:${colorOf(p.backgroundColor)}`,
    p.size && `font-size:${TOKENS.fontSize[p.size]}`, p.size && `line-height:${TOKENS.leading[p.size]}`,
    weight && `font-weight:${TOKENS.weight[weight]}`, weight && `font-variation-settings:"wght" ${TOKENS.weight[weight]}`,
    p.tabular === true ? 'font-variant-numeric:tabular-nums' : undefined, deco && `text-decoration:${deco}`, ...(inText ? [] : flow)].filter(Boolean).join(';')
}
const el = (tag, css, text) => { const node = document.createElement(tag); if (css) node.style.cssText = css; if (text !== undefined) node.textContent = text; return node }
const isRow = p => (p.flexDirection === undefined || String(p.flexDirection).startsWith('row')) && p.alignItems === undefined
const draw = (node, ctx) => {
  if (typeof node === 'string') return document.createTextNode(node)
  const p = node.props ?? {}
  if (node.type === 'Box') {
    const floats = (node.children ?? []).some(child => typeof child !== 'string' && child.type === 'Box' && child.props?.position === 'absolute')
    const box = el('div', boxCss(p, floats))
    if (!ctx.inClient && isRow(p)) box.setAttribute('data-engine-row', '')
    for (const child of node.children ?? []) box.appendChild(draw(child, { ...ctx, inText: false }))
    return box
  }
  if (node.type === 'Text') {
    const span = el('span', textCss(p, ctx.inText))
    for (const child of node.children ?? []) span.appendChild(draw(child, { ...ctx, inText: true }))
    return span
  }
  if (node.type === 'Button') {
    const button = el('button')
    if (p.plain) button.setAttribute('data-press-plain', '')
    else if (p.variant === 'primary') button.setAttribute('data-press-variant', 'primary')
    if (p.dimColor) button.setAttribute('data-press-dim', '')
    button.appendChild(el('span', '', p.label))
    return button
  }
  if (node.type === 'Input') {
    const lines = (p.rows ?? 1) > 1
    const form = el('form', `display:inline-flex;align-items:${lines ? 'flex-start' : 'center'};gap:${TOKENS.gap.xs};min-width:0;max-width:100%;margin:0`)
    if (lines) form.setAttribute('data-engine-input', 'lines')
    const field = el(lines ? 'textarea' : 'input')
    field.setAttribute('data-held-field', ''); if (lines) { field.rows = p.rows; field.style.resize = 'none' } else field.type = 'text'
    if (p.placeholder) field.placeholder = p.placeholder
    if (p.value) field.value = p.value
    form.appendChild(field)
    if (p.submitLabel !== undefined) { const b = el('button', '', p.submitLabel); b.type = 'submit'; form.appendChild(b) }
    return form
  }
  if (node.type === 'Link') {
    const anchor = el('a', 'color:inherit;text-decoration:none;cursor:pointer')
    anchor.href = p.href ?? ''
    if ((node.children ?? []).length === 0) anchor.textContent = p.label ?? p.href ?? ''
    for (const child of node.children ?? []) anchor.appendChild(draw(child, { ...ctx, inText: true }))
    return anchor
  }
  if (node.type === 'Svg') {
    const img = el('img', `display:block;flex-shrink:0;${num(p.width) === undefined ? '' : `width:${p.width}px;`}${num(p.height) === undefined ? '' : `height:${p.height}px;`}`)
    img.alt = p.alt ?? ''
    img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(p.source ?? '')}`
    return img
  }
  if (node.type === 'Client') {
    const height = size(p, 'height', 'lh'); const grow = num(p.flexGrow)
    const wrap = el('div', ['display:flex', 'flex-direction:column', 'flex-shrink:0', 'overflow:hidden', 'max-width:100%', size(p, 'width', 'ch') && `width:${size(p, 'width', 'ch')}`, height && `height:${height}`, grow !== undefined && `flex-grow:${grow}`].filter(Boolean).join(';'))
    const slot = el('div', height !== undefined || (grow ?? 0) > 0 ? 'display:grid;flex:1 1 0px;min-height:1lh' : '')
    const root = el('div', 'display:flex;flex-direction:column;min-width:0;min-height:1lh;contain:layout paint;--engine-row-unit:1lh')
    root.className = 'client'
    root.appendChild(draw(ctx.clients[p.key], { ...ctx, inClient: true, inText: false }))
    slot.appendChild(root); wrap.appendChild(slot)
    return wrap
  }
  return el('span', 'color:red', `[${node.type}]`)
}
window.renderMock = (dump, mode, width) => {
  theme = THEMES[mode]
  const pane = el('div', `width:${width}px;background:${theme.page};color:${theme.text};font-family:"Anthropic Sans",system-ui,sans-serif;font-size:14px;line-height:20px;font-weight:400;font-variation-settings:"wght" 400`)
  pane.className = `pane ${mode}`
  pane.style.setProperty('--ghost', theme.ghost); pane.style.setProperty('--field', theme.field); pane.style.setProperty('--ring', theme.fieldRing)
  pane.style.setProperty('--secondary', theme.secondary); pane.style.setProperty('--primary', theme.primary); pane.style.setProperty('--on-primary', theme.onPrimary)
  pane.style.setProperty('--muted', theme.subtle); pane.style.setProperty('--dim', theme.inactive); pane.style.setProperty('--text', theme.text)
  pane.appendChild(draw(dump.tree, { clients: dump.clients, inText: false, inClient: false }))
  document.body.appendChild(pane)
}
