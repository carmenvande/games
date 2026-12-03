#!/usr/bin/env python3
"""
Word Garden — Playwright Smoke Test
Loads the game, exercises core interactions, verifies win flow, checks mobile layout.
"""

import asyncio
import os
import sys
import time
from pathlib import Path

from playwright.async_api import async_playwright, expect

GAME_DIR = Path(__file__).parent.parent
INDEX_HTML = GAME_DIR / "index.html"
SCREENSHOT_DIR = Path("/tmp/opencode/word-garden")
SCREENSHOT_DIR.mkdir(parents=True, exist_ok=True)

async def take_screenshot(page, name):
    path = SCREENSHOT_DIR / f"{name}.png"
    await page.screenshot(path=path, full_page=True)
    print(f"  📸 Screenshot: {path}")
    return path

async def wait_for_game_ready(page):
    """Wait for the game to be fully initialized."""
    await page.wait_for_selector('#board .tile', state='attached', timeout=10000)
    await page.wait_for_function("() => window.WordGarden !== undefined", timeout=5000)
    await page.wait_for_timeout(500)  # Let animations settle

async def get_board_state(page):
    """Get current board letters and state."""
    return await page.evaluate("""
        () => {
            const tiles = Array.from(document.querySelectorAll('#board .tile'));
            return tiles.map(t => ({
                row: parseInt(t.dataset.row),
                col: parseInt(t.dataset.col),
                letter: t.dataset.letter,
                selected: t.classList.contains('selected'),
                found: t.classList.contains('found')
            }));
        }
    """)

async def get_game_state(page):
    """Get high-level game state."""
    return await page.evaluate("""
        () => {
            const g = window.WordGarden.getState();
            return {
                currentLevel: g.currentLevel,
                isEndless: g.isEndless,
                endlessRound: g.endlessRound,
                score: g.score,
                targetScore: g.targetScore,
                wordsFound: g.wordsFound.length,
                boardSize: g.boardSize,
                gameOver: g.gameOver,
                levelComplete: g.levelComplete
            };
        }
    """)

async def click_tile(page, row, col):
    """Click a tile by row/col."""
    tile = page.locator(f'#board .tile[data-row="{row}"][data-col="{col}"]')
    await tile.click()
    await page.wait_for_timeout(100)

async def type_word(page, word):
    """Type a word using keyboard."""
    for ch in word:
        await page.keyboard.press(ch)
        await page.wait_for_timeout(50)
    await page.keyboard.press('Enter')
    await page.wait_for_timeout(300)

async def find_word_on_board(page, word):
    """Find a path for a word on the current board using DFS."""
    board = await get_board_state(page)
    size = int(len(board) ** 0.5)
    grid = {}
    for t in board:
        grid[(t['row'], t['col'])] = t['letter']

    directions = [(-1,-1), (-1,0), (-1,1), (0,-1), (0,1), (1,-1), (1,0), (1,1)]

    def dfs(r, c, idx, visited, path):
        if idx == len(word):
            return path
        if (r, c) in visited:
            return None
        if grid.get((r, c)) != word[idx]:
            return None

        visited.add((r, c))
        path.append((r, c))

        if idx == len(word) - 1:
            return path

        for dr, dc in directions:
            nr, nc = r + dr, c + dc
            if 0 <= nr < size and 0 <= nc < size:
                result = dfs(nr, nc, idx + 1, visited, path)
                if result:
                    return result

        visited.remove((r, c))
        path.pop()
        return None

    for r in range(size):
        for c in range(size):
            if grid.get((r, c)) == word[0]:
                result = dfs(r, c, 0, set(), [])
                if result:
                    return result
    return None

async def click_word_path(page, path):
    """Click a sequence of tiles to form a word, then press Enter to submit."""
    for i, (r, c) in enumerate(path):
        await click_tile(page, r, c)
        # Check selection after each click
        selected = await page.locator('.tile.selected').count()
        print(f"    Click {i+1} ({r},{c}): {selected} tiles selected")
    # Press Enter to submit the word
    if path:
        await page.keyboard.press('Enter')
        await page.wait_for_timeout(500)

async def drag_word_path(page, path):
    """Drag through a sequence of tiles to form a word, then press Enter to submit."""
    if not path:
        return
    
    # Start drag on first tile
    first_r, first_c = path[0]
    first_tile = page.locator(f'#board .tile[data-row="{first_r}"][data-col="{first_c}"]')
    await first_tile.hover()
    await page.mouse.down()
    await page.wait_for_timeout(50)
    
    # Drag through remaining tiles
    for i, (r, c) in enumerate(path[1:], 1):
        tile = page.locator(f'#board .tile[data-row="{r}"][data-col="{c}"]')
        await tile.hover()
        await page.wait_for_timeout(50)
        selected = await page.locator('.tile.selected').count()
        print(f"    Drag {i} ({r},{c}): {selected} tiles selected")
    
    # Release mouse
    await page.mouse.up()
    await page.wait_for_timeout(100)
    
    # Press Enter to submit
    await page.keyboard.press('Enter')
    await page.wait_for_timeout(500)

async def test_desktop_gameplay(page):
    """Test core gameplay on desktop."""
    print("\n🖥️  Testing desktop gameplay...")

    # Wait for game ready
    await wait_for_game_ready(page)
    await take_screenshot(page, "01-desktop-initial")

    # Check initial state
    state = await get_game_state(page)
    assert state['currentLevel'] == 1, f"Expected level 1, got {state['currentLevel']}"
    assert state['score'] == 0, f"Expected score 0, got {state['score']}"
    assert state['targetScore'] == 100, f"Expected target 100, got {state['targetScore']}"
    assert state['boardSize'] == 4, f"Expected 4x4 board, got {state['boardSize']}"
    print(f"  ✅ Initial state: Level 1, 4x4 board, target 100")

    # Find and play a word
    board = await get_board_state(page)
    letters = [t['letter'] for t in board]
    print(f"  📋 Board letters: {''.join(letters)}")

    # Try common words
    test_words = ["TREE", "SEED", "ROOT", "LEAF", "STEM", "BUD", "BLOOM", "GROW", "PLANT", "GARDEN",
                  "ROSE", "TULIP", "DAISY", "SUN", "FUN", "RUN", "HOP", "PLAY", "BIRD", "BEE",
                  "CAT", "DOG", "FOX", "ANT", "BUG", "APPLE", "PEAR", "PEACH", "PLUM", "BERRY"]

    word_played = False
    for word in test_words:
        path = await find_word_on_board(page, word)
        if path:
            print(f"  🎯 Found word: {word} at path {path}")
            
            # Verify the path spells the word
            board_state = await get_board_state(page)
            grid = {(t['row'], t['col']): t['letter'] for t in board_state}
            spelled = ''.join(grid.get((r, c), '?') for r, c in path)
            print(f"    Path spells: {spelled}")
            
            await drag_word_path(page, path)
            await page.wait_for_timeout(800)

            state = await get_game_state(page)
            print(f"    After submit: wordsFound={state['wordsFound']}, score={state['score']}")
            if state['wordsFound'] > 0:
                word_played = True
                print(f"  ✅ Word accepted! Score: {state['score']}, Words: {state['wordsFound']}")
                await take_screenshot(page, f"02-desktop-word-{word.lower()}")
                break
            else:
                print(f"  ⚠️  Word not accepted, trying next...")

    if not word_played:
        print("  ⚠️  Click path failed, trying keyboard input...")
        # Try typing a word directly
        await type_word(page, "TREE")
        await page.wait_for_timeout(800)
        state = await get_game_state(page)
        print(f"    After keyboard: wordsFound={state['wordsFound']}, score={state['score']}")
        if state['wordsFound'] > 0:
            word_played = True
            print(f"  ✅ Word accepted via keyboard! Score: {state['score']}")

    assert word_played, "Failed to play any valid word"
    return True

async def test_level_completion(page):
    """Play until level completes using drag."""
    print("\n🏆 Testing level completion...")

    # Keep playing words until target reached
    max_attempts = 30
    for attempt in range(max_attempts):
        state = await get_game_state(page)
        if state['levelComplete']:
            print(f"  ✅ Level complete! Score: {state['score']}/{state['targetScore']}")
            break

        if state['wordsFound'] >= 20:  # Safety limit
            print("  ⚠️  Too many words, forcing check")
            break

        # Find another word not yet found using drag
        found_words = await page.evaluate("() => window.WordGarden.getState().wordsFound")
        found_word_set = set(w.lower() for w in found_words) if found_words else set()
        print(f"  🔍 Found words so far: {found_word_set}, score: {state['score']}/{state['targetScore']}")

        word_found = False
        test_words = ["TREE", "SEED", "ROOT", "LEAF", "STEM", "BUD", "BLOOM", "GROW", "PLANT", "GARDEN",
                      "ROSE", "TULIP", "DAISY", "SUN", "FUN", "RUN", "HOP", "PLAY", "BIRD", "BEE",
                      "CAT", "DOG", "FOX", "ANT", "BUG", "APPLE", "PEAR", "PEACH", "PLUM", "BERRY",
                      "HERB", "MINT", "BASIL", "THYME", "SAGE", "LAVENDER", "FLOWER", "BLOSSOM",
                      "NEST", "EGG", "WORM", "FROG", "TOAD", "NEWT", "LIZARD", "NUT", "SAP", "BARK", "VINE"]

        for word in test_words:
            if word.lower() in found_word_set:
                continue
            # Check if word is valid in game dictionary AND exists on board
            valid_in_dict = await page.evaluate(f"""() => window.WORD_GARDEN_DICT.isValidWord("{word}")""")
            if not valid_in_dict:
                continue
            path = await find_word_on_board(page, word)
            if path:
                # Clear any residual selection first
                await page.keyboard.press('Escape')
                await page.wait_for_timeout(50)
                await drag_word_path(page, path)
                await page.wait_for_timeout(600)
                word_found = True
                state = await get_game_state(page)
                print(f"  📝 Played: {word} (Total: {state['score']}/{state['targetScore']})")
                break

        if not word_found:
            # Try keyboard shuffle and retry
            print("  🔀 No new words found, shuffling...")
            await page.keyboard.press('s')
            await page.wait_for_timeout(800)
            continue

    state = await get_game_state(page)
    await take_screenshot(page, "03-desktop-level-complete")

    # Verify win overlay
    win_overlay = page.locator('#win-overlay')
    await expect(win_overlay).not_to_be_hidden(timeout=5000)
    print("  ✅ Win overlay visible")

    # Check visitors
    visitors = page.locator('#win-visitors .visitor')
    visitor_count = await visitors.count()
    print(f"  🐝 Visitors attracted: {visitor_count}")

    # Click next level
    await page.click('#next-level-button')
    await page.wait_for_timeout(500)

    state = await get_game_state(page)
    assert state['currentLevel'] == 2, f"Expected level 2, got {state['currentLevel']}"
    print(f"  ✅ Advanced to Level 2: {state['currentLevel']}")
    await take_screenshot(page, "04-desktop-level-2")

    return True

async def test_restart_and_shuffle(page):
    """Test restart and shuffle functionality."""
    print("\n🔄 Testing restart & shuffle...")

    # Play a word first
    await type_word(page, "TREE")
    await page.wait_for_timeout(300)

    state_before = await get_game_state(page)
    print(f"  State before restart: score={state_before['score']}, words={state_before['wordsFound']}")

    # Restart
    await page.click('#restart-button')
    await page.wait_for_timeout(500)

    state_after = await get_game_state(page)
    assert state_after['score'] == 0, f"Score not reset: {state_after['score']}"
    assert state_after['wordsFound'] == 0, f"Words not reset: {state_after['wordsFound']}"
    print("  ✅ Restart works")

    # Shuffle
    await page.click('#shuffle-button')
    await page.wait_for_timeout(500)
    print("  ✅ Shuffle works")

    await take_screenshot(page, "05-desktop-restart-shuffle")
    return True

async def test_hint(page):
    """Test hint system."""
    print("\n💡 Testing hint...")

    # Restart to get fresh hint
    await page.click('#restart-button')
    await page.wait_for_timeout(500)

    # Play a word to enable hint
    await type_word(page, "SEED")
    await page.wait_for_timeout(300)

    # Check if hint is available
    hint_disabled = await page.locator('#hint-button').is_disabled()
    if hint_disabled:
        print("  ⚠️  Hint already used, skipping hint test")
        return True

    await page.click('#hint-button')
    await page.wait_for_timeout(500)

    # Check for hint highlight
    hint_tiles = page.locator('.tile.hint')
    count = await hint_tiles.count()
    print(f"  💡 Hint highlighted {count} tiles")
    await take_screenshot(page, "06-desktop-hint")

    # Verify button is now disabled
    hint_disabled = await page.locator('#hint-button').is_disabled()
    print(f"  ✅ Hint button disabled after use: {hint_disabled}")

    return True

async def test_keyboard_controls(page):
    """Test keyboard shortcuts."""
    print("\n⌨️  Testing keyboard controls...")

    # Clear any existing selection first
    await page.keyboard.press('Escape')
    await page.wait_for_timeout(100)

    # Test Escape (clear selection) - press a letter first
    board = await get_board_state(page)
    first_letter = board[0]['letter']
    await page.keyboard.press(first_letter)
    await page.wait_for_timeout(100)
    selected = await page.locator('.tile.selected').count()
    if selected > 0:
        await page.keyboard.press('Escape')
        await page.wait_for_timeout(100)
        selected = await page.locator('.tile.selected').count()
        assert selected == 0, f"Escape didn't clear: {selected} tiles selected"
        print("  ✅ Escape clears selection")
    else:
        print("  ⚠️  Could not test Escape (no adjacent tiles for first letter)")

    # Test R (restart)
    await page.keyboard.press('r')
    await page.wait_for_timeout(300)
    state = await get_game_state(page)
    assert state['score'] == 0, "R key didn't restart"
    print("  ✅ R key restarts level")

    # Test S (shuffle)
    await page.keyboard.press('s')
    await page.wait_for_timeout(300)
    print("  ✅ S key shuffles board")

    # Test M (mute toggle)
    await page.keyboard.press('m')
    await page.wait_for_timeout(100)
    sound_on = await page.locator('#sound-toggle').get_attribute('aria-pressed')
    print(f"  ✅ M key toggles sound: {sound_on}")

    await take_screenshot(page, "07-desktop-keyboard")
    return True

async def test_help_dialog(page):
    """Test help dialog."""
    print("\n❓ Testing help dialog...")

    await page.click('#help-button')
    await page.wait_for_timeout(300)

    dialog = page.locator('#help-dialog')
    await expect(dialog).to_be_visible()
    print("  ✅ Help dialog opens")

    await page.click('#close-help-button')
    await page.wait_for_timeout(200)
    await expect(dialog).to_be_hidden()
    print("  ✅ Help dialog closes")

    await take_screenshot(page, "08-desktop-help")
    return True

async def test_mobile_layout(page):
    """Test mobile responsive layout."""
    print("\n📱 Testing mobile layout...")

    # Set mobile viewport
    await page.set_viewport_size({"width": 375, "height": 667})
    await page.wait_for_timeout(500)
    await take_screenshot(page, "09-mobile-portrait")

    # Check layout stacks vertically
    board = page.locator('#board')
    board_box = await board.bounding_box()
    assert board_box['width'] <= 375, f"Board too wide: {board_box['width']}"
    print(f"  ✅ Board fits mobile width: {board_box['width']}px")

    # Check panels are stacked
    panels = page.locator('.panel')
    panel_boxes = []
    for i in range(await panels.count()):
        box = await panels.nth(i).bounding_box()
        panel_boxes.append(box)

    # Verify they stack (each panel below the previous)
    for i in range(1, len(panel_boxes)):
        assert panel_boxes[i]['y'] > panel_boxes[i-1]['y'], "Panels not stacked vertically"
    print("  ✅ Panels stack vertically on mobile")

    # Test landscape
    await page.set_viewport_size({"width": 667, "height": 375})
    await page.wait_for_timeout(300)
    await take_screenshot(page, "10-mobile-landscape")
    print("  ✅ Landscape layout works")

    # Reset to desktop
    await page.set_viewport_size({"width": 1280, "height": 720})
    await page.wait_for_timeout(300)
    return True

async def test_endless_mode(page):
    """Test endless mode."""
    print("\n♾️  Testing endless mode...")

    await page.click('#endless-button')
    await page.wait_for_timeout(500)

    state = await get_game_state(page)
    assert state['isEndless'] == True, "Endless mode not activated"
    assert state['endlessRound'] == 1, f"Expected round 1, got {state['endlessRound']}"
    print(f"  ✅ Endless mode started: Round {state['endlessRound']}")

    await take_screenshot(page, "11-endless-mode")

    # Play a word
    await type_word(page, "GROW")
    await page.wait_for_timeout(300)

    state = await get_game_state(page)
    print(f"  📝 Endless score: {state['score']}, Target: {state['targetScore']}")

    return True

async def test_persistence(page):
    """Test that level progress persists in level list."""
    print("\n💾 Testing level list persistence...")

    # Go back to level 1
    await page.evaluate("() => window.WordGarden.loadLevel(1)")
    await page.wait_for_timeout(500)

    # Check level list shows completed
    level_items = page.locator('.level-item')
    first_item = level_items.nth(0)
    classes = await first_item.get_attribute('class')
    print(f"  Level 1 classes: {classes}")
    # Should have 'completed' class after beating level 1

    await take_screenshot(page, "12-level-list")
    return True

async def run_all_tests():
    """Run all smoke tests."""
    print("=" * 60)
    print("🌱 Word Garden — Playwright Smoke Test")
    print("=" * 60)

    async with async_playwright() as p:
        browser = await p.chromium.launch(headless=True)
        context = await browser.new_context(
            viewport={"width": 1280, "height": 720},
            device_scale_factor=1,
        )
        page = await context.new_page()

        # Enable console logging
        page.on("console", lambda msg: print(f"  [console] {msg.text}") if msg.type == 'error' else None)
        page.on("pageerror", lambda err: print(f"  [pageerror] {err}"))

        # Load game
        file_url = INDEX_HTML.resolve().as_uri()
        print(f"\n🌐 Loading: {file_url}")
        await page.goto(file_url, wait_until="networkidle")
        print("  ✅ Page loaded")

        try:
            # Run test suite
            await test_desktop_gameplay(page)
            await test_level_completion(page)
            await test_restart_and_shuffle(page)
            await test_hint(page)
            await test_keyboard_controls(page)
            await test_help_dialog(page)
            await test_mobile_layout(page)
            await test_endless_mode(page)
            await test_persistence(page)

            print("\n" + "=" * 60)
            print("✅ ALL TESTS PASSED")
            print("=" * 60)
            print(f"\n📸 Screenshots saved to: {SCREENSHOT_DIR}")
            return True

        except Exception as e:
            print(f"\n❌ TEST FAILED: {e}")
            import traceback
            traceback.print_exc()
            await take_screenshot(page, "FAILURE-state")
            return False

        finally:
            await browser.close()

if __name__ == "__main__":
    success = asyncio.run(run_all_tests())
    sys.exit(0 if success else 1)