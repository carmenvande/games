"""Optional browser smoke test for Lumen Link.

Run with: python3 test/browser_smoke.py
Requires the Python Playwright package and a Playwright Chromium browser.
"""

from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import threading

from playwright.sync_api import sync_playwright


ROOT = Path(__file__).resolve().parents[1]


class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, format, *args):
        pass


def main():
    handler = partial(QuietHandler, directory=str(ROOT))
    server = ThreadingHTTPServer(("127.0.0.1", 0), handler)
    thread = threading.Thread(target=server.serve_forever, daemon=True)
    thread.start()
    url = f"http://127.0.0.1:{server.server_port}/"

    try:
        with sync_playwright() as playwright:
            browser = playwright.chromium.launch(headless=True)
            page = browser.new_page(viewport={"width": 1440, "height": 1050}, device_scale_factor=1)
            console_errors = []
            page_errors = []
            page.on("console", lambda message: console_errors.append(message.text) if message.type == "error" else None)
            page.on("pageerror", lambda error: page_errors.append(str(error)))

            page.goto(url, wait_until="networkidle")
            assert page.title() == "Lumen Link — A Tiny Circuit Puzzle"
            assert page.locator(".tile").count() == 9
            assert page.locator("#moves-value").inner_text() == "0"

            engine_results = page.evaluate(
                """() => {
                  const engine = window.LumenEngine;
                  return engine.LEVEL_CONFIGS.map((_, levelIndex) => {
                    const level = engine.createLevel(levelIndex);
                    const startedComplete = engine.isComplete(level);
                    level.currentMasks.forEach((mask, index) => {
                      const turns = engine.rotationsToSolve(mask, level.solutionMasks[index]);
                      level.rotations[index] = engine.normalizeRotation(level.rotations[index] + turns);
                      level.currentMasks[index] = engine.rotateMask(level.solutionMasks[index], level.rotations[index]);
                    });
                    return {
                      startedComplete,
                      solvable: engine.isComplete(level),
                      par: level.par,
                      tiles: level.currentMasks.length,
                    };
                  });
                }"""
            )
            assert all(not result["startedComplete"] for result in engine_results)
            assert all(result["solvable"] for result in engine_results)
            assert all(result["par"] > 0 for result in engine_results)

            page.screenshot(path="/tmp/opencode/lumen-link.png", full_page=True)

            page.locator("#sound-toggle").click()
            assert page.locator("#sound-toggle").get_attribute("aria-pressed") == "false"
            page.locator("#sound-toggle").click()
            assert page.locator("#sound-toggle").get_attribute("aria-pressed") == "true"

            page.locator(".tile").nth(1).click()
            assert page.locator("#moves-value").inner_text() == "1"
            assert page.locator("#undo-button").is_enabled()
            page.locator("#undo-button").click()
            assert page.locator("#moves-value").inner_text() == "0"

            page.locator("#hint-button").click()
            assert page.locator("#toast").inner_text() == "This tile needs a turn. Try rotating it."

            page.locator("#help-button").click()
            assert page.locator("#help-dialog").is_visible()
            page.locator("#start-playing-button").click()
            assert not page.locator("#help-dialog").is_visible()

            turns = page.evaluate(
                """() => {
                  const engine = window.LumenEngine;
                  const level = engine.createLevel(0);
                  return level.currentMasks.map((mask, index) =>
                    index === level.source ? 0 : engine.rotationsToSolve(mask, level.solutionMasks[index])
                  );
                }"""
            )
            for index, count in enumerate(turns):
                for _ in range(count):
                    page.locator(".tile").nth(index).click()

            page.wait_for_selector("#win-overlay:not([hidden])", timeout=5000)
            assert page.locator("#win-stars .earned").count() == 3
            assert page.locator("#overall-progress").inner_text() == "1 / 6"
            page.screenshot(path="/tmp/opencode/lumen-link-win.png", full_page=True)

            page.locator("#next-level-button").click()
            assert page.locator(".tile").count() == 16
            assert page.locator("#level-title").inner_text() == "Side Branch"

            page.reload(wait_until="networkidle")
            assert page.locator("#overall-progress").inner_text() == "1 / 6"
            assert page.locator(".level-button").nth(0).get_attribute("class").endswith("completed")

            page.set_viewport_size({"width": 390, "height": 844})
            assert page.locator(".board").is_visible()
            assert page.locator(".level-panel").is_visible()
            page.screenshot(path="/tmp/opencode/lumen-link-mobile.png", full_page=True)

            assert not console_errors, f"Console errors: {console_errors}"
            assert not page_errors, f"Page errors: {page_errors}"
            browser.close()

        print("Browser smoke test passed.")
    finally:
        server.shutdown()
        server.server_close()


if __name__ == "__main__":
    main()
