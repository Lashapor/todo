import json, sys
from pathlib import Path
from playwright.sync_api import sync_playwright
here = Path(sys.argv[1])
out = sys.argv[2]
with sync_playwright() as p:
    browser = p.chromium.launch(headless=True)
    page = browser.new_page(viewport={'width': 1800, 'height': 900}, device_scale_factor=2)
    page.goto((here / 'mock.html').as_uri())
    scenes = sorted(path.name for path in here.glob('dump58*.json'))
    plan = [(name, 'light', 527) for name in scenes] + [(name.replace('58', '40'), 'light', 372) for name in scenes if (here / name.replace('58', '40')).exists()] + [(name, 'dark', 527) for name in scenes]
    for name, mode, width in plan:
        page.evaluate('([d, m, w]) => window.renderMock(d, m, w)', [json.loads((here / name).read_text()), mode, width])
    page.wait_for_timeout(400)
    print(page.evaluate('''() => { const s = document.createElement('span'); s.style.cssText='position:absolute;visibility:hidden;width:64ch;height:1lh'; document.querySelector('.pane').appendChild(s); const r = s.getBoundingClientRect(); return {ch: r.width/64, lh: r.height, font: document.fonts.check('14px "Anthropic Sans"')} }'''))
    page.screenshot(path=out, full_page=True)
    browser.close()
