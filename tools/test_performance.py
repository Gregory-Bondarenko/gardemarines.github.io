"""Offline estimate of cold-load bytes at 390 CSS pixels, DPR 2, AVIF."""
import gzip
import re
import unittest
from urllib.parse import urlsplit

from test_site import Page, ROOT


def transfer(path):
    data = path.read_bytes()
    if path.suffix in {".html", ".js", ".css", ".svg", ".json"}:
        data = gzip.compress(data, compresslevel=6)
    return len(data) + 300


class MobileBudget(unittest.TestCase):
    def test_mobile_assets(self):
        css = (ROOT / "assets/css/site.css").read_text(encoding="utf8")
        fonts = set(re.findall(r"url\((/assets/fonts/[^)]+)\)", css))
        self.assertIn("/assets/images/aurora-mobile.avif", css)
        self.assertIn("/assets/images/aurora-mobile.webp", css)
        for src in re.findall(r"url\((/assets/[^)]+)\)", css):
            self.assertTrue((ROOT / src.lstrip("/")).is_file(), src)

        for file in ROOT.rglob("*.html"):
            page = Page(file)
            if "<nav " not in page.source:
                continue
            with self.subTest(page=file.relative_to(ROOT)):
                urls = set(fonts)
                picture = None
                for tag, a in page.tags:
                    if tag == "source":
                        picture = a["srcset"]
                    if "srcset" in a:
                        for item in a["srcset"].split(","):
                            name = item.split()[0]
                            self.assertTrue((ROOT / name.lstrip("/")).is_file(), name)
                    src = a.get("src")
                    if tag == "img":
                        src = picture or src
                        picture = None
                        if "preview" in src:
                            self.assertEqual(a.get("loading"), "lazy")
                    if tag == "link" and a.get("rel") in ("stylesheet", "icon", "preload"):
                        if a.get("media") == "(width > 720px)":
                            continue
                        src = a["href"]
                    if src:
                        self.assertTrue(src.startswith("/assets/"), src)
                        urls.add(urlsplit(src).path)

                limit = 110_000
                if "radarCanvas" in page.source:
                    self.assertIn("/assets/images/aurora-mobile.avif", urls)
                    self.assertNotIn("/assets/images/aurora.webp", urls)
                    urls.add("/assets/images/chart.svg")
                    limit = 185_000
                elif "fleet-archive" in page.source:
                    limit = 150_000
                elif file.name == "404.html":
                    urls.add("/assets/images/aurora-mobile.avif")
                    limit = 160_000
                elif "schedule-27.js" in page.source:
                    urls.add("/assets/data/wc27.json")
                total = transfer(file) + sum(transfer(ROOT / url[1:]) for url in urls)
                self.assertLessEqual(total, limit, f"{file.name}: {total} bytes")
