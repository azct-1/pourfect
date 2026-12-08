"""Shared test setup: one headless Chromium browser, and a fresh page per test.

The app is plain HTML/CSS/JS with no build step, so the tests open index.html
straight from disk. Every test starts with empty browser storage.
"""
from pathlib import Path

import pytest
from playwright.sync_api import sync_playwright

APP_URL = (Path(__file__).resolve().parent.parent / "index.html").as_uri()


@pytest.fixture(scope="session")
def browser():
    """Start Chromium once for the whole test run."""
    with sync_playwright() as p:
        b = p.chromium.launch()
        yield b
        b.close()


@pytest.fixture
def page(browser):
    """A fresh tab with the app loaded. Fails the test on any JavaScript error."""
    context = browser.new_context(viewport={"width": 1200, "height": 900})
    pg = context.new_page()
    errors = []
    pg.on("pageerror", lambda e: errors.append(str(e)))
    pg.goto(APP_URL)
    pg.errors = errors
    yield pg
    context.close()
    assert not errors, f"JavaScript errors: {errors}"


def open_tab(pg, name):
    """Click one of the three top tabs: Study Cards, Drink Builder or Setup."""
    pg.click(f"nav.tabs button:has-text('{name}')")


def save_recipes(pg, recipes):
    """Put house recipes straight into saved storage, then reload the app."""
    pg.evaluate(
        "r => localStorage.setItem('bts-local', JSON.stringify({config: {}, recipes: r}))",
        recipes,
    )
    pg.reload()


def build_with_hints(pg, max_taps=40):
    """Finish the current Drink Builder drink by always tapping what Hint highlights.

    Returns None on success, or a short reason if the drink got stuck.
    """
    for _ in range(max_taps):
        if pg.locator("#station .result").count():
            return None
        pg.click("#hintBtn")
        target = pg.locator("#station .hinted")
        if target.count() != 1:
            return f"hint highlighted {target.count()} buttons"
        target.click()
    return "never reached the result screen"
