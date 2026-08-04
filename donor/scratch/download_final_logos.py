# scratch/download_final_logos.py
import urllib.request
import sys

urls = {
  'https://static.tgbwidget.com/organization_logo/532fc357-bb08-45f5-a093-db62397ac68e.jpg': 'images/liberty.jpg',
  'https://static.tgbwidget.com/organization_logo/5f7e7195-a210-4b81-8289-29a0384ab25d.jpg': 'images/ojb.jpg',
  'https://static.tgbwidget.com/organization_logo/6e838778-b7ef-4933-8925-6247c4514b35.jpg': 'images/chabad.jpg',
  'https://static.tgbwidget.com/organization_logo/7c71727b-bddd-406f-9b0f-bac755b1099c.jpg': 'images/upward.jpg',
  'https://static.tgbwidget.com/organization_logo/91fae5ea-cc20-47b2-8807-13d3aa1c058a.jpg': 'images/ryse.jpg'
}

headers = {
    'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/115.0.0.0 Safari/537.36'
}

for url, path in urls.items():
    try:
        print(f"Downloading {url} to {path} (timeout=8)...")
        req = urllib.request.Request(url, headers=headers)
        with urllib.request.urlopen(req, timeout=8) as response:
            data = response.read()
            with open(path, 'wb') as f:
                f.write(data)
            print(f"Success! Size: {len(data)} bytes")
    except Exception as e:
        print(f"Failed to download {url}: {e}")
