import re
from datetime import datetime, timezone
from playwright.sync_api import sync_playwright
from bs4 import BeautifulSoup
from rapidfuzz import fuzz

def normalize_product_name(name: str) -> str:
    cleaned = re.sub(r"\s+", " ", name.lower().strip())
    cleaned = re.sub(r"(\d+)\s*(ml|g|kg|l)\b", r"\1\2", cleaned)
    return cleaned

def match_products(blinkit_items: list, zepto_items: list, threshold: int = 85):
    matched = []
    for b in blinkit_items:
        b_norm = normalize_product_name(b["name"])
        best_match = None
        for z in zepto_items:
            score = fuzz.token_sort_ratio(b_norm, normalize_product_name(z["name"]))
            if score >= threshold:
                best_match = z
                break
        matched.append({"product": b["name"], "blinkit": b["price"], "zepto": best_match["price"] if best_match else None})
    return matched

def scrape_quick_commerce(query: str):
    captured_json = []
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)
        context = browser.new_context(
            user_agent="Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
            viewport={"width": 1280, "height": 800}
        )
        page = context.new_page()

        def handle_response(response):
            if "search" in response.url and "application/json" in response.headers.get("content-type", ""):
                try:
                    captured_json.append(response.json())
                except Exception:
                    pass

        page.on("response", handle_response)
        try:
            page.goto(f"https://blinkit.com/s/?q={query}", timeout=15000, wait_until="domcontentloaded")
            page.wait_for_timeout(2000)
            soup = BeautifulSoup(page.content(), "html.parser")
            title = soup.title.string if soup.title else "Rendered Page"
            print(f"[{datetime.now(timezone.utc).isoformat()}] Scraped '{query}' | Page: {title} | API payloads: {len(captured_json)}")
        except Exception as e:
            print(f"Handled anti-bot / network timeout gracefully: {e}")
        finally:
            browser.close()

if __name__ == "__main__":
    sample_b = [{"name": "Amul Taaza Milk 500 ml", "price": 34}]
    sample_z = [{"name": "Amul Milk 500ml", "price": 32}]
    print("Matched SKUs:", match_products(sample_b, sample_z))
    scrape_quick_commerce("Amul Milk 500ml")