"""Capture comparable offline Cabinet Studio views using Playwright Chromium."""
import argparse
from pathlib import Path
from playwright.sync_api import sync_playwright


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--baseline", type=Path, required=True)
    parser.add_argument("--candidate", type=Path, required=True)
    parser.add_argument("--output", type=Path, required=True)
    args = parser.parse_args()
    args.output.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch()
        for width, height, size in [(390, 844, "mobile"), (1440, 900, "desktop")]:
            for root, name in [(args.baseline, "main"), (args.candidate, "candidate")]:
                page = browser.new_page(viewport={"width": width, "height": height})
                page.set_default_timeout(120000)
                errors = []
                page.on("pageerror", lambda error: errors.append(str(error)))
                page.goto((root / "index.html").resolve().as_uri(), wait_until="load", timeout=120000)
                # Only the candidate must boot directly into Proposed with wiring visible.
                # The main-branch baseline still opens its historical default.
                if name == "candidate":
                    assert page.locator("#plan").evaluate("(el) => el.classList.contains('active')"), "Proposed layout is not the default"
                    assert page.locator("#showPlanned").is_checked(), "Proposed wiring is disabled at startup"
                    assert page.locator("#board").locator("rect").count() > 0, "SVG cabinet preview did not render"
                    assert not errors, f"Startup JavaScript errors: {errors}"
                page.locator("#plan").click()
                page.locator("#board").scroll_into_view_if_needed()
                page.screenshot(path=str(args.output / f"{size}-{name}-page.png"))
                board = page.locator("#board")
                board.screenshot(path=str(args.output / f"{size}-{name}-backplate.png"))
                for region, box in [("lower-rail", "150 365 250 155"), ("vfd", "295 135 140 180")]:
                    original = board.get_attribute("viewBox")
                    board.evaluate("""(el, box) => {
                      el.setAttribute('viewBox', box);
                      el.style.width='100%'; el.style.maxHeight='none';
                      el.style.height='auto'; el.style.aspectRatio=box.split(' ').slice(2).join(' / ');
                    }""", box)
                    board.screenshot(path=str(args.output / f"{size}-{name}-{region}.png"))
                    board.evaluate("""(el, original) => {
                      el.setAttribute('viewBox', original);
                      el.style.removeProperty('aspect-ratio'); el.style.removeProperty('height');
                    }""", original)
                for surface in ["door", "panel-a", "panel-b"]:
                    page.locator("#surface").select_option(surface)
                    board.screenshot(path=str(args.output / f"{size}-{name}-{surface}.png"))
                if errors:
                    raise RuntimeError(f"{name} {size}: {errors}")
                page.close()
        browser.close()


if __name__ == "__main__":
    main()
