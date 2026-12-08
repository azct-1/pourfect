"""Tests for the drink library and the Drink Builder."""
from conftest import build_with_hints, open_tab, save_recipes


def library(page):
    """Read the built-in drinks and the allowed values straight from the running app."""
    return page.evaluate(
        """() => ({drinks: DEFAULTS, glasses: Object.keys(GL), methods: Object.keys(METHOD),
                  spirits: Object.keys(SP), garnishes: Object.keys(GARNISH),
                  families: FAMILIES.map(f => f[0]), cards: CARDS.map(c => c.family)})"""
    )


def test_library_has_70_drinks_with_unique_ids(page):
    drinks = library(page)["drinks"]
    ids = [d["id"] for d in drinks]
    assert len(drinks) == 70
    assert len(ids) == len(set(ids))


def test_every_drink_uses_known_values(page):
    lib = library(page)
    for d in lib["drinks"]:
        assert d["glass"] in lib["glasses"], d["name"]
        assert d["method"] in lib["methods"], d["name"]
        assert d["sp"] in lib["spirits"], d["name"]
        assert d["kind"] in ("Cocktail", "Shot"), d["name"]
        assert all(g in lib["garnishes"] for g in d["gar"]), d["name"]
        assert d["steps"], f"{d['name']} has no steps"
    assert all(f in lib["families"] for f in lib["cards"])


def test_every_ingredient_has_an_amount_name_and_tier(page):
    for d in library(page)["drinks"]:
        assert d["ing"], f"{d['name']} has no ingredients"
        for amount, name, tier, *_ in d["ing"]:
            assert amount.strip() and name.strip(), d["name"]
            assert tier in (0, 1, 2, 3), f"{d['name']}: {name} has tier {tier}"


def test_every_builtin_drink_can_be_finished(page):
    """Follow the Hint button through all 70 drinks; none may get stuck."""
    open_tab(page, "Drink Builder")
    values = page.locator("#drinkSel option").evaluate_all("os => os.map(o => [o.value, o.text])")
    assert len(values) == 70
    stuck = []
    for value, name in values:
        page.select_option("#drinkSel", value)
        problem = build_with_hints(page)
        if problem:
            stuck.append((name, problem))
    assert not stuck


def test_recipe_listing_same_ingredient_twice_can_be_finished(page):
    """Regression test, debugging log #1: the second "Simple syrup" button used to
    point at the first one, so the drink could never be finished."""
    save_recipes(page, [{
        "id": "house-test", "name": "Double Syrup", "kind": "Cocktail", "sp": "rum",
        "family": "house", "glass": "rocks", "method": "Shake", "serve": "Rocks",
        "ing": [["1 oz", "Simple syrup", 1, ""], ["2 oz", "White rum", 3, ""],
                ["½ oz", "Simple syrup", 1, ""]],
        "gar": [], "steps": [],
    }])
    open_tab(page, "Drink Builder")
    value = page.locator("#drinkSel option", has_text="Double Syrup").get_attribute("value")
    page.select_option("#drinkSel", value)
    assert build_with_hints(page) is None


def test_wrong_glass_is_flagged(page):
    """Picking a glass the drink isn't served in shows a correction and stays on step 1."""
    open_tab(page, "Drink Builder")
    page.select_option("#drinkSel", label="Lemon Drop Martini")
    page.click("#station [data-g='shot']")
    assert page.locator("#station .feedback.bad").count() == 1
    assert page.locator("#station h3", has_text="Which glass?").count() == 1


def test_got_it_updates_known_count(page):
    open_tab(page, "Study Cards")
    page.click("#flip")
    page.click("#v-deck button:has-text('Got it')")
    assert "1 / 70" in page.locator("#v-deck .progress").inner_text()


def test_how_to_note_shows_first_and_stays_closed(page):
    """First-time visitors (like a recruiter) see how to use the demo, once."""
    note = page.locator("#howto")
    assert note.is_visible()
    assert "Drink Builder" in note.inner_text() and "nothing is sent anywhere" in note.inner_text()
    page.click("#howtoX")
    assert not note.is_visible()
    page.reload()
    assert not page.locator("#howto").is_visible()
