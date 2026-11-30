# How the Claude desktop app draws this mod

Facts a change to `todo/` must respect to keep working in the real app. Facts marked **(renderer)** were read from the desktop app's bundled renderer source, not from the documented API, and can change with an app update; re-check them after one. Everything else comes from the API types in `todo/.claude-plugin/types/claude-code/index.d.ts` or from the engine's test kit.

## Units and boxes

- Box `width` is in character cells (`ch`, about 8.4px), `height` in lines (`lh`, 20px). Fractions are allowed: `height={0.05}` is a 1px line, `width={0.12}` about 1px.
- Numeric vertical padding, margin and gap count half a line per unit in the hook tree (`paddingY={0.5}` is 5px) and a full line per unit inside a `Client`. Horizontal ones count `ch` in both.
- A Box with any `borderStyle` gets a default padding of 12px 16px. Always pass `padding={0}` with a border, then set `paddingX` and `paddingY` yourself.
- **(renderer)** Border radius is fixed: 8px for any `borderStyle`, 12px for `round`. A small bordered box is a pill or a circle; any other corner shape has to be an Svg.
- Theme keys that follow light and dark mode on desktop: `text`, `inactive`, `subtle`, `promptBorder` (strong border), `promptBorderShimmer` (hairline), `success`, `error`, `warning`, `suggestion` (accent). **(renderer)** `userMessageBackground` maps to an opaque surface color and is what floating menus use as their background. Hex with alpha (`#7f848e1f`) works everywhere.

## Native elements

- A `Button` draws only its `label`, in the default text color. Text children, colors and sizes inside a Button are ignored. Anything colored or custom-shaped that must be clickable is a Client part that posts a message.
- An `Input` draws its Enter button only when `submitLabel` is set; without it, Enter still submits, and in a multi-line field a new line needs Shift+Enter. The mod sets `submitLabel` only on the terminal.
- A single-line `Input` has a fixed width (about 20 characters) and cannot be stretched. A multi-line one (`rows` of 2 or more) is a native textarea that fills its container. **(renderer)** The textarea has padding 8px 12px, a 20px line, an inset 1px ring, and its focus ring is an outer box-shadow.
- **(renderer)** Every redraw of the pane builds new `input` and `textarea` elements (only iframes are kept). Before the swap the renderer reads each field's live text, its drawn `value` and the caret; afterwards it puts the live text back only when the new `value` prop equals the one drawn before, then restores focus and the old caret offsets. A `value` that changes while someone types therefore replaces their text with the older prop and lands the caret at the old offset in different text. Keep `value` fixed while a field is typed in; `rows` may change.
- Clipped full-width field (the search field): a Box with `flexGrow={1}`, a border, `padding={0}`, `overflow="hidden"` and a fixed height equal to the Create button, holding a two-row Input inside an inner Box with negative margins (`marginTop` about -0.55, `marginLeft` and `marginRight` -0.12). The textarea's own ring and second line are clipped, so it reads as a one-line field with native caret, selection and paste. The clip also hides the focus ring, and the mod cannot detect focus to replace it. The clear mark is a Client chip in an absolutely positioned Box inside the wrapper.
- The read view of a description is drawn in the hook tree with `Box`, `Text` and `Link`. A `Link` inside a `Text` is accepted, so a paragraph stays one wrapping Text.
- A `Link` opens only an `https:` address on desktop; anything else is drawn as plain text. The markdown parser therefore turns `http://`, scheme-less targets and `www.` words into `https://` when drawing, and leaves other schemes as typed.

## Clients (`hooks/list.tsx` and `hooks/parts/`)

- Everything that needs colored text, exact sizes, icons or click zones is a part of the single surface module `./list.tsx`, which dispatches each `kind` to its file in `hooks/parts/`. The `module="./list.tsx"` literal must stay a string literal in one JSX place in `register.tsx`; parts are a discriminated union on `kind`.
- Inside a Client only Box and Text are offered on `surface.elements`. An Svg is emitted through the string tag, `h('Svg', { source, alt, width, height })`. **(renderer)** A Pane Client accepts `Box, Text, Button, Input, Select and Svg`; a `BesidePrompt` Client accepts only Box and Text. The terminal draws text glyphs instead (compact path).
- Draw every Svg at exactly its viewBox size (a 16 by 16 viewBox at width and height 16, integer values). A scaled viewBox or a non-integer size renders soft. Colors inside an Svg are hex (theme keys do not reach inside the image); fading is an `opacity` attribute on the `<svg>`. Gradients use local `#id` references only.
- Hover state must be read at event time: `leave` always sets the state to not hovered, `enter` and hover `move` read `surface.state` inside the handler. A value captured when the part was drawn goes stale between two quick events and leaves rows highlighted.
- **(renderer)** A press captures the pointer, so `move` events keep arriving outside the region with `y` negative above and beyond the rows below; moves are throttled to 16ms. Escape never reaches a Client (the renderer blurs the region on Escape).
- **(renderer)** While the pointer is pressed anywhere in a Pane (except on a native select), the Pane's tree is not redrawn: new trees from the hooks module wait until the release. Props that the pane tree hands to Clients therefore stay as they were at the press, and nothing the hooks module draws in the tree in reaction to a message is visible during the press. The pressed Client's own content still redraws from its local state (the old content is hidden, not removed, so pointer capture survives).
- **(renderer)** Other Clients keep running during that press: each Client's `surface.every` is its own interval and keeps ticking, the hold that defers a Client's redraw is tracked on that Client's own element only, and a `ui.message` answer of `{ props }` goes straight to the posting instance and redraws it without a pane render. The drop line uses this: an `underlay` Client under the rows polls the hooks module (it is mounted only while drag is possible, because an absolute Box would cover an opened task's fields and links), which keeps the live drag in a module variable (not in state) and answers with the line's position. Read from the renderer bundle; the line has not yet been seen in the app.
- `surface.post` delivers one message per frame; a later post in the same frame replaces an undelivered one. Combine what must arrive together into one message.

## Painting order and floating menus

- Each Client root is its own paint layer, painted in tree order, so an absolutely positioned Box is painted under any Client that comes later in the tree.
- Floating menus therefore use `flexDirection="column-reverse"` with children passed in reversed order (visually later is earlier in the tree) on the root column, the groups column and each group's column. The menu is an absolute Box that is the last child of the clicked row's wrapper.
- A bordered Box with `overflow: 'hidden'` should clip its children to its 8px corners, as CSS does (seen in the mock, not yet in the app); the opened task card relies on it so the tinted header row does not poke past the rounded corners. A menu that must hang over such a box therefore lives outside it, as a later sibling in an enclosing `position: relative` Box. An absolute Box's `top` counts from that Box's padding edge, so the enclosing Box's own `paddingY` and the card border (about 0.05 lines) are added to the menu's offset.
- Nothing between a floating menu and the pane root may have `overflow: 'hidden'`. The pane root clips its content, so when a menu hangs below the last row the mod adds a bottom spacer as tall as the overhang.
- An absolutely positioned Box also paints over native fields, buttons and links, so a full-pane click backdrop is impossible. Clicks on empty space are caught by an in-flow filler Client below the list.

## Limits

- One drawn pane may hold at most 100,000 characters of text, Client props included. Sending per-row data that grows with the number of rows to every row (once, drop offsets for dragging) passed it with about 145 tasks and the pane stopped drawing. Give large per-row data only to the row that needs it.
- A Client's props are at most 100,000 characters serialized.

## What the mod cannot see

- Focus changes of native fields (`ui.focus` is a request to move focus, not a notification).
- Clicks outside the pane, for example in the chat.
- Escape pressed while a Client has focus.
- Which address a `Link` click actually opened.

## The mock

`tools/desktop-mock/` renders dumped trees headless with Playwright and the app's font. A temporary test mounts the pane on the `desktop` surface, sizes every Client with `ui.resize`, drives pointer events, and prints `ui.drawn()` plus `ui.drawn({ in: key })` for every Client as JSON; `shot.py <dir> <out.png>` renders every `dump58*.json` (527px light and dark) and matching `dump40*.json` (372px light). `ui.drawn()` refuses trees the surface would refuse, so the dump is also a validity check.

The mock models the app's box rules, units, the fixed radius, bordered-box padding, absolute offsets, the textarea's padding and ring, overflow clipping, Svg as an image and Link as an inline anchor. It proves geometry and layout. It does not prove theme colors, the app's exact font metrics, pointer delivery, focus, or what a click opens.
