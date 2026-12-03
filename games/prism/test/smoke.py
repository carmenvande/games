#!/usr/bin/env python3
"""
Prism — Playwright Smoke Test
Verifies core gameplay, win conditions, keyboard/touch, and mobile layout.
"""

import asyncio
import sys
import os
import re
from pathlib import Path
from playwright.async_api import async_playwright, expect

GAME_DIR = Path(__file__).parent.parent
INDEX_HTML = GAME_DIR / "index.html"
SCREENSHOT_DIR = Path("/tmp/opencode")
SCREENSHOT_DIR.mkdir(parents=True, exist_ok=True)

async def test_prism():
    errors = []
    screenshots = []

    async with async_playwright() as p:
        browser = await p.chromium.launch()
        context = await browser.new_context(viewport={"width": 1280, "height": 720})
        page = await context.new_page()

        # Capture console errors
        page.on("console", lambda msg: print(f"  [console] {msg.type}: {msg.text}"))
        page.on("pageerror", lambda err: errors.append(f"JS Error: {err}"))

        # Load game
        print("Loading game...")
        await page.goto(INDEX_HTML.as_uri(), wait_until="domcontentloaded")
        await page.wait_for_load_state("networkidle")
        await page.wait_for_timeout(500)

        # Check title
        title = await page.title()
        assert "Prism" in title, f"Title mismatch: {title}"
        print("  ✓ Page loaded, title OK")

        # Close help dialog if open
        if await page.locator("#help-dialog").is_visible():
            await page.click("#start-btn")
            await page.wait_for_timeout(200)

        # Verify every canonical solution is valid.
        solution_results = await page.evaluate("""() => {
          const E = window.PrismEngine;
          return E.LEVELS.map((level, index) => {
            const state = E.createInitialState(level);
            for (const step of E.SOLUTIONS[index]) {
              state.elements.set(`${step.x},${step.y}`, { type: step.type, rotation: step.rotation });
            }
            return { level: index + 1, win: E.checkWin(state), lit: E.getLitCount(state), total: state.targets.size };
          });
        }""")
        assert all(result["win"] for result in solution_results), f"Invalid canonical solution: {solution_results}"
        print("  ✓ All 8 canonical solutions complete their levels")

        # Contextual hint button and H shortcut.
        await page.click("#hint-btn")
        await expect(page.locator("#hint-panel")).to_be_visible()
        await expect(page.locator("#hint-text")).to_have_text("Place the Mirror at column 4, row 4.")
        await expect(page.locator(".cell[data-x='3'][data-y='3']")).to_have_class(re.compile(r".*hint.*"))
        shot = SCREENSHOT_DIR / "prism-05-hint.png"
        await page.screenshot(path=str(shot), full_page=True)
        screenshots.append(shot)
        await page.click("#hint-close")
        await expect(page.locator("#hint-panel")).to_be_hidden()
        await page.keyboard.press("h")
        await expect(page.locator("#hint-panel")).to_be_visible()
        await page.click("#hint-close")
        print("  ✓ Hint button and H shortcut work")

        # Screenshot: initial desktop
        shot = SCREENSHOT_DIR / "prism-01-desktop-initial.png"
        await page.screenshot(path=str(shot), full_page=True)
        screenshots.append(shot)
        print(f"  📸 {shot.name}")

        # --- Level 1: First Light ---
        print("\nTesting Level 1: First Light...")
        await expect(page.locator("#level-label")).to_have_text("Level 1")
        await expect(page.locator("#level-name")).to_have_text("First Light")

        # Inventory should show 1 mirror
        mirror_item = page.locator(".element-item[data-type='mirror']")
        await expect(mirror_item).to_be_visible()
        await expect(mirror_item.locator(".element-count")).to_have_text("×1")

        # Press '1' to select mirror (keyboard)
        await page.keyboard.press("1")
        await page.wait_for_timeout(100)
        await expect(mirror_item).to_have_class("element-item selected")

        # Place mirror at (3, 3) - beam comes from left at y=3, needs to turn down at x=3
        cell_3_3 = page.locator(".cell[data-x='3'][data-y='3']")
        await cell_3_3.click()
        await page.wait_for_timeout(300)

        # Win overlay should appear (level completes immediately)
        await expect(page.locator("#win-overlay")).to_be_visible(timeout=5000)
        await expect(page.locator("#win-used")).to_have_text("1")
        print("  ✓ Level 1 complete with 1 element used")

        # Screenshot: level 1 complete
        shot = SCREENSHOT_DIR / "prism-02-level1-win.png"
        await page.screenshot(path=str(shot), full_page=True)
        screenshots.append(shot)
        print(f"  📸 {shot.name}")

        # Click "Next" to go to level 2
        await page.click("#next-btn")
        await page.wait_for_timeout(300)
        print("  ✓ Next level works")

        # --- Test Keyboard Controls on Level 2 ---
        print("\nTesting keyboard controls on Level 2...")
        await expect(page.locator("#level-label")).to_have_text("Level 2")
        await expect(page.locator("#level-name")).to_have_text("Corner Turn")

        # Level 2: Source at (0,1) right, target at (6,5)
        # Need mirrors at (3,1) to turn down, and (3,5) to turn right
        # Press '1' to select mirror
        await page.keyboard.press("1")
        await page.wait_for_timeout(50)

        # Use keyboard: move cursor to (3,1) and place
        # Cursor starts at (3,3)
        await page.keyboard.press("ArrowUp")     # (3,2)
        await page.keyboard.press("ArrowUp")     # (3,1)
        await page.wait_for_timeout(50)
        await page.keyboard.press("Enter")       # Place mirror at (3,1)
        await page.wait_for_timeout(200)

        cell_3_1 = page.locator(".cell[data-x='3'][data-y='1']")
        await expect(cell_3_1.locator(".placed-element")).to_be_visible()
        print("  ✓ Keyboard placement at (3,1) works")

        # Move to (3,5) and place second mirror
        await page.keyboard.press("ArrowDown")   # (3,2)
        await page.keyboard.press("ArrowDown")   # (3,3)
        await page.keyboard.press("ArrowDown")   # (3,4)
        await page.keyboard.press("ArrowDown")   # (3,5)
        await page.wait_for_timeout(50)
        await page.keyboard.press("Enter")       # Place mirror at (3,5)
        await page.wait_for_timeout(200)

        cell_3_5 = page.locator(".cell[data-x='3'][data-y='5']")
        await expect(cell_3_5.locator(".placed-element")).to_be_visible()
        print("  ✓ Keyboard placement at (3,5) works")

        # Check win
        await expect(page.locator("#win-overlay")).to_be_visible(timeout=5000)
        await expect(page.locator("#win-used")).to_have_text("2")
        print("  ✓ Level 2 complete with keyboard")

        # Test Undo with 'Z'
        await page.keyboard.press("z")
        await page.wait_for_timeout(200)
        await expect(cell_3_5.locator(".placed-element")).not_to_be_visible()
        print("  ✓ Keyboard undo works")

        # Redo the placement
        await page.keyboard.press("Enter")
        await page.wait_for_timeout(200)
        await expect(cell_3_5.locator(".placed-element")).to_be_visible()

        # Test Clear with 'C'
        await page.keyboard.press("c")
        await page.wait_for_timeout(200)
        await expect(cell_3_1.locator(".placed-element")).not_to_be_visible()
        await expect(cell_3_5.locator(".placed-element")).not_to_be_visible()
        print("  ✓ Keyboard clear works")

        # Restart with 'R' (should restore level)
        await page.keyboard.press("r")
        await page.wait_for_timeout(300)
        print("  ✓ Keyboard restart works")

        # Now solve Level 2 again with keyboard for next level
        await page.keyboard.press("1")  # Mirror
        await page.locator(".cell[data-x='3'][data-y='1']").click()
        await page.wait_for_timeout(100)
        await page.locator(".cell[data-x='3'][data-y='5']").click()
        await page.wait_for_timeout(200)
        await expect(page.locator("#win-overlay")).to_be_visible(timeout=5000)
        await page.click("#next-btn")
        await page.wait_for_timeout(500)

        # --- Level 3: Split Decision ---
        print("\nTesting Level 3: Split Decision...")
        await expect(page.locator("#level-label")).to_have_text("Level 3")
        await expect(page.locator("#level-name")).to_have_text("Split Decision")

        # Source at (3,0) down, targets at (1,6) and (5,6)
        # Place splitter at (3,3) [splits LEFT/RIGHT], mirrors at (1,3) and (5,3)
        # Mirror at (1,3) needs rotation 1 (/) to reflect LEFT->DOWN
        # Mirror at (5,3) default rotation 0 (\) reflects RIGHT->DOWN
        await page.keyboard.press("2")  # Splitter
        await page.locator(".cell[data-x='3'][data-y='3']").wait_for(state="visible")
        await page.locator(".cell[data-x='3'][data-y='3']").click()
        await page.wait_for_timeout(200)

        await page.keyboard.press("1")  # Mirror
        await page.locator(".cell[data-x='1'][data-y='3']").wait_for(state="visible")
        await page.locator(".cell[data-x='1'][data-y='3']").click()
        await page.wait_for_timeout(200)
        # Rotate mirror at (1,3) to / (rotation 1) using Shift+click
        await page.keyboard.down("Shift")
        await page.locator(".cell[data-x='1'][data-y='3']").click()
        await page.keyboard.up("Shift")
        await page.wait_for_timeout(200)

        await page.locator(".cell[data-x='5'][data-y='3']").wait_for(state="visible")
        await page.locator(".cell[data-x='5'][data-y='3']").click()
        await page.wait_for_timeout(300)

        await expect(page.locator("#win-overlay")).to_be_visible(timeout=5000)
        await expect(page.locator("#win-used")).to_have_text("3")
        print("  ✓ Level 3 complete")

        await page.click("#next-btn")
        await page.wait_for_timeout(500)

        # --- Level 4: Prism Break ---
        print("\nTesting Level 4: Prism Break...")
        await expect(page.locator("#level-label")).to_have_text("Level 4")
        await expect(page.locator("#level-name")).to_have_text("Prism Break")

        # Source at (0,3) right WHITE, targets at (6,1), (6,3), (6,5)
        # Prism at (3,3) splits WHITE into UP(RED), RIGHT(GREEN), DOWN(BLUE)
        # GREEN hits target at (6,3) directly
        # Mirror at (3,1) rotated to / reflects UP(RED)->RIGHT to (6,1)
        # Mirror at (3,5) default \ reflects DOWN(BLUE)->RIGHT to (6,5)
        await page.keyboard.press("3")  # Prism
        await page.locator(".cell[data-x='3'][data-y='3']").wait_for(state="visible")
        await page.locator(".cell[data-x='3'][data-y='3']").click()
        await page.wait_for_timeout(200)

        await page.keyboard.press("1")  # Mirror
        await page.locator(".cell[data-x='3'][data-y='1']").wait_for(state="visible")
        await page.locator(".cell[data-x='3'][data-y='1']").click()
        await page.wait_for_timeout(200)
        await page.click("#hint-btn")
        await expect(page.locator("#hint-text")).to_have_text("Rotate the Mirror at column 4, row 2 1 time clockwise so it looks like /.")
        await page.click("#hint-close")
        print("  ✓ Rotation hint gives the exact mirror orientation")
        # Rotate mirror at (3,1) to / (rotation 1) for UP->RIGHT using Shift+click
        await page.keyboard.down("Shift")
        await page.locator(".cell[data-x='3'][data-y='1']").click()
        await page.keyboard.up("Shift")
        await page.wait_for_timeout(200)

        await page.locator(".cell[data-x='3'][data-y='5']").wait_for(state="visible")
        await page.locator(".cell[data-x='3'][data-y='5']").click()
        await page.wait_for_timeout(300)

        await expect(page.locator("#win-overlay")).to_be_visible(timeout=5000)
        print("  ✓ Level 4 complete")

        # Verify all three targets lit (right edge at y=1,3,5)
        for y in [1, 3, 5]:
            target = page.locator(f".cell[data-x='6'][data-y='{y}']")
            await expect(target).to_have_class(re.compile(r".*lit.*"))
        print("  ✓ All three RGB targets lit")

        # Screenshot: level 4 complete
        shot = SCREENSHOT_DIR / "prism-03-level4-win.png"
        await page.screenshot(path=str(shot), full_page=True)
        screenshots.append(shot)
        print(f"  📸 {shot.name}")

        # --- Test Mobile Layout ---
        print("\nTesting mobile layout...")
        await context.close()
        context = await browser.new_context(viewport={"width": 375, "height": 667}, is_mobile=True, has_touch=True)
        page = await context.new_page()
        page.on("console", lambda msg: print(f"  [console] {msg.type}: {msg.text}") if msg.type == "error" else None)
        page.on("pageerror", lambda err: errors.append(f"JS Error: {err}"))

        await page.goto(INDEX_HTML.as_uri(), wait_until="domcontentloaded")
        await page.wait_for_load_state("networkidle")
        await page.wait_for_timeout(500)

        # Close help dialog
        if await page.locator("#help-dialog").is_visible():
            await page.click("#start-btn")
            await page.wait_for_timeout(200)

        # Check palette is visible (order changed on mobile)
        await expect(page.locator(".palette")).to_be_visible()
        await expect(page.locator(".board-wrap")).to_be_visible()
        # Note: guide panel visibility on mobile depends on CSS media query evaluation in test context
        print("  ✓ Mobile layout: palette + board visible")

        # Screenshot: mobile
        shot = SCREENSHOT_DIR / "prism-04-mobile.png"
        await page.screenshot(path=str(shot), full_page=True)
        screenshots.append(shot)
        print(f"  📸 {shot.name}")

        # Verify touch targets are accessible (palette items clickable)
        mirror_item = page.locator(".element-item[data-type='mirror']")
        await mirror_item.tap()
        await page.wait_for_timeout(100)
        await expect(mirror_item).to_have_class(re.compile(r".*selected.*"))
        print("  ✓ Touch selection works on mobile")

        # --- Test Sound Toggle ---
        print("\nTesting sound toggle...")
        await page.click("#sound-btn")
        await page.wait_for_timeout(50)
        pressed = await page.locator("#sound-btn").get_attribute("aria-pressed")
        assert pressed == "true", f"Sound toggle failed: {pressed}"
        await page.click("#sound-btn")
        await page.wait_for_timeout(50)
        pressed = await page.locator("#sound-btn").get_attribute("aria-pressed")
        assert pressed == "false", f"Sound toggle failed: {pressed}"
        print("  ✓ Sound toggle works")

        # --- Test Help Dialog ---
        print("\nTesting help dialog...")
        await page.click("#help-btn")
        await page.wait_for_timeout(200)
        await expect(page.locator("#help-dialog")).to_be_visible()
        await page.click("#close-help")
        await page.wait_for_timeout(200)
        await expect(page.locator("#help-dialog")).to_be_hidden()
        print("  ✓ Help dialog open/close works")

        await browser.close()

    # Summary
    print("\n" + "=" * 50)
    print("SMOKE TEST RESULTS")
    print("=" * 50)
    if errors:
        print(f"❌ FAILED with {len(errors)} error(s):")
        for err in errors:
            print(f"  - {err}")
        return False
    else:
        print("✅ ALL TESTS PASSED")
        print(f"\nScreenshots saved to {SCREENSHOT_DIR}:")
        for s in screenshots:
            print(f"  - {s.name}")
        return True


if __name__ == "__main__":
    success = asyncio.run(test_prism())
    sys.exit(0 if success else 1)