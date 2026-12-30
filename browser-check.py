"""Optional browser smoke test. Start the app with DEMO_DATA=false DB_PATH=:memory: npm start.
Then install Playwright and its Chromium browser and run python browser-check.py."""
import os
from playwright.sync_api import sync_playwright, expect
base = os.environ.get("APP_URL", "http://127.0.0.1:8080")
with sync_playwright() as p:
    options = {"headless": True}
    if os.environ.get("CHROMIUM_PATH"):
        options["executable_path"] = os.environ["CHROMIUM_PATH"]
    browser = p.chromium.launch(**options)
    page = browser.new_page(accept_downloads=True)
    page.goto(base)
    expect(page.get_by_role("heading", name="Application tracker")).to_be_visible()
    page.get_by_role("button", name="New application").click()
    page.get_by_label("Company", exact=True).fill("Smoke Test Studio")
    page.get_by_label("Role", exact=True).fill("Node.js Developer")
    page.get_by_role("button", name="Save application").click()
    row = page.get_by_role("row").filter(has_text="Smoke Test Studio")
    expect(row).to_be_visible()
    row.get_by_label("Move Smoke Test Studio to stage").select_option("applied")
    expect(row.get_by_text("Applied", exact=True)).to_be_visible()
    row.get_by_role("button", name="View Smoke Test Studio details").click()
    expect(page.get_by_text("Saved → Applied")).to_be_visible()
    page.get_by_role("button", name="Edit application").click()
    page.get_by_label("Role", exact=True).fill("Full Stack Engineer")
    page.get_by_role("button", name="Save application").click()
    expect(row.get_by_text("Full Stack Engineer")).to_be_visible()
    page.get_by_role("searchbox", name="Search applications").fill("Does not exist")
    expect(page.get_by_text("No matching opportunities.", exact=False)).to_be_visible()
    page.get_by_role("button", name="Clear filters").click()
    expect(row).to_be_visible()
    with page.expect_download() as download:
        page.get_by_role("link", name="Export CSV").click()
    assert download.value.suggested_filename == "career-pipeline.csv"
    page.on("dialog", lambda dialog: dialog.accept())
    row.get_by_role("button", name="Delete Smoke Test Studio").click()
    expect(row).to_have_count(0)
    page.set_viewport_size({"width": 390, "height": 844})
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    browser.close()
print("Browser workflow passed.")
