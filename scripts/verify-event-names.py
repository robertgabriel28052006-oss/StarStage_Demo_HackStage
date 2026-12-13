from playwright.sync_api import sync_playwright

with sync_playwright() as p:
    browser = p.chromium.launch(headless=True)
    page = browser.new_page()
    page.goto("http://localhost:5173")
    page.wait_for_load_state("networkidle")
    
    select = page.locator("select[aria-label='Eveniment']")
    options = select.locator("option")
    count = options.count()
    
    print(f"Număr de opțiuni: {count}")
    for i in range(count):
        print(f"Opțiunea {i+1}: {options.nth(i).text_content()}")
    
    browser.close()
