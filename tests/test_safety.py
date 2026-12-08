"""Safety and privacy tests: user text, damaged saved data, and outside requests."""
import json
import re
from pathlib import Path

import pytest

from conftest import open_tab, save_recipes

ROOT = Path(__file__).resolve().parent.parent
TRICKY_NAME = 'Rum & Coke <img src=x onerror="window.__ran=1">'


def test_recipe_text_is_shown_as_text_not_run_as_code(page):
    """Type HTML into the real recipe form; it must appear as plain text everywhere."""
    open_tab(page, "Setup")
    page.click("#v-setup button:has-text('Add a recipe')")
    page.fill("#fName", TRICKY_NAME)
    row = page.locator("#ingRows .ing-row").first.locator("input")
    row.nth(0).fill("2 oz")
    row.nth(1).fill('Cola & <b>"classic"</b>')
    page.fill("#fNote", "<script>window.__ran=2</script>")
    page.click("#fSave")

    assert TRICKY_NAME in page.locator("#houseList").inner_text()
    open_tab(page, "Study Cards")
    page.select_option("#jumpSel", label=TRICKY_NAME)
    page.click("#flip")
    open_tab(page, "Drink Builder")
    page.select_option("#drinkSel", label=TRICKY_NAME)
    assert TRICKY_NAME in page.locator("#station").inner_text()
    assert page.evaluate("window.__ran") is None
    assert page.locator("img[src='x']").count() == 0


DAMAGED = {
    "blank recipe entry": {"bts-local": json.dumps({"recipes": [None]})},
    "recipes not a list": {"bts-local": json.dumps({"recipes": {"a": 1}})},
    "config is null": {"bts-local": json.dumps({"config": None})},
    "rank is text": {"dbt-tier": "abc"},
    "rank too high": {"dbt-tier": "99"},
    "known cards not a list": {"cfd-known": "{}"},
    "not JSON at all": {"bts-local": "{oops", "dbt-best": "{oops"},
}


@pytest.mark.parametrize("store", DAMAGED.values(), ids=DAMAGED.keys())
def test_app_still_opens_with_damaged_saved_data(page, store):
    """Regression test, debugging log #2. The page fixture fails on any JS error."""
    page.evaluate("s => { for (const k in s) localStorage.setItem(k, s[k]) }", store)
    page.reload()
    open_tab(page, "Drink Builder")
    assert page.locator("#station h3", has_text="Which glass?").count() == 1


def test_blank_recipe_entry_is_skipped_but_good_ones_load(page):
    page.evaluate("""() => localStorage.setItem('bts-local', JSON.stringify({recipes: [null,
        {id: 'h1', name: 'Good One', ing: [['1 oz', 'Gin', 3, '']]}]}))""")
    page.reload()
    assert page.locator("#jumpSel option", has_text="Good One").count() == 1


def test_page_cannot_send_data_anywhere(page):
    """The Content-Security-Policy blocks every network request from the app's code."""
    result = page.evaluate(
        "() => fetch('https://example.com/collect').then(() => 'sent', () => 'blocked')"
    )
    assert result == "blocked"
    page.errors.clear()  # the blocked request is expected, not an app bug


def test_no_outside_web_addresses_in_the_code():
    """No trackers, CDNs or font services: everything ships in this repo."""
    files = [ROOT / "index.html", *ROOT.glob("js/*.js"), *ROOT.glob("css/*.css")]
    found = [(f.name, m) for f in files for m in re.findall(r"https?://[^\s\"')]+", f.read_text("utf-8"))]
    assert not found


def test_no_secrets_in_the_code():
    patterns = [r"sk-[A-Za-z0-9]{20,}", r"AKIA[0-9A-Z]{16}", r"api[_-]?key\s*[:=]", r"Bearer\s+[A-Za-z0-9]"]
    files = [ROOT / "index.html", *ROOT.glob("js/*.js")]
    for f in files:
        text = f.read_text("utf-8")
        for p in patterns:
            assert not re.search(p, text, re.I), f"{f.name} matches {p}"
