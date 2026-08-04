# scratch/scrape_charities.py
import urllib.request
import re
import json

url = "https://thegivingblock.com/donate/"
headers = {
    "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/115.0.0.0 Safari/537.36"
}

try:
    req = urllib.request.Request(url, headers=headers)
    with urllib.request.urlopen(req, timeout=15) as response:
        html = response.read().decode('utf-8')
        print("HTML length:", len(html))
        
        # Look for organization names, logos, or JSON data in the script tags
        # Sometimes there is a __NEXT_DATA__ JSON block in Next.js apps!
        next_data_match = re.search(r'<script id="__NEXT_DATA__" type="application/json">(.*?)</script>', html)
        if next_data_match:
            print("Found __NEXT_DATA__ JSON block!")
            json_str = next_data_match.group(1)
            with open("scratch/next_data.json", "w") as f:
                f.write(json_str)
            data = json.loads(json_str)
            print("Next.js JSON loaded successfully.")
        else:
            print("No __NEXT_DATA__ script tag found. Scanning for static.tgbwidget.com urls...")
            urls = re.findall(r'https://static\.tgbwidget\.com/organization_logo/[a-zA-Z0-9\-]+\.(?:jpg|png|jpeg)', html)
            print(f"Found {len(urls)} organization logo URLs:")
            for u in set(urls)[:20]:
                print(u)
except Exception as e:
    print("Error:", e)
