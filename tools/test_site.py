"""Offline checks for the published site, independent of the schedule importer."""
import json
import re
import unittest
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urljoin, urlsplit
from xml.etree import ElementTree

ROOT = Path(__file__).resolve().parents[1]
ORIGIN = "https://gardemarines.ru"


class Page(HTMLParser):
    def __init__(self, path):
        super().__init__()
        self.tags = []
        self.source = path.read_text(encoding="utf-8")
        self.feed(self.source)
        self.close()

    def handle_starttag(self, tag, attrs):
        self.tags.append((tag, dict(attrs)))


class SiteTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.pages = {}
        for file in ROOT.rglob("*.html"):
            page = Page(file)
            if "<nav " in page.source:
                route = "/" + file.relative_to(ROOT).as_posix().removesuffix("index.html")
                cls.pages[route] = page

    def test_sitemap_and_translations(self):
        urls = [e.text for e in ElementTree.parse(ROOT / "sitemap.xml").iterfind(".//{*}loc")]
        self.assertCountEqual(urls, [ORIGIN + p for p in self.pages if not p.endswith("404.html")])
        for route, page in self.pages.items():
            with self.subTest(route=route):
                ru = route.removeprefix("/en") if route.startswith("/en/") else route
                en = "/en" + ru
                self.assertIn(en, self.pages)
                self.assertIn(ru, self.pages)
                self.assertIn('lang="{}"'.format("en" if route == en else "ru"), page.source)
                if route.endswith("404.html"):
                    continue
                links = [a for tag, a in page.tags if tag == "link"]
                self.assertEqual([a["href"] for a in links if a.get("rel") == "canonical"], [ORIGIN + route])
                for lang, path in (("ru", ru), ("en", en)):
                    self.assertTrue(any(a.get("hreflang") == lang and a["href"] == ORIGIN + path for a in links))

    def test_internal_links_and_assets(self):
        for route, page in self.pages.items():
            for tag, attrs in page.tags:
                dest = attrs.get("src") or attrs.get("href")
                if not dest:
                    continue
                url = urlsplit(urljoin(ORIGIN + route, dest))
                if url.hostname != "gardemarines.ru":
                    continue
                with self.subTest(route=route, link=dest):
                    file = ROOT / url.path.lstrip("/")
                    self.assertTrue((file / "index.html" if file.is_dir() else file).is_file())
                    if url.fragment:
                        self.assertIn(url.fragment, [a.get("id") for _, a in self.pages[url.path].tags])

    def test_about_redirects(self):
        for path, target in (("privacy.html", "/about/"), ("privacy/index.html", "/about/"),
                             ("en/privacy/index.html", "/en/about/")):
            self.assertIn("url=" + target, (ROOT / path).read_text(encoding="utf-8"))
            self.assertIn(target, self.pages)

    def test_statistics(self):
        script = (ROOT / "assets/js/statistics.js").read_text(encoding="utf-8")
        values = json.loads(re.search(r"const values = (.+)", script)[1])
        self.assertEqual(len(values), 3)
        for win, kd in values:
            self.assertTrue(0 <= win <= 100 and kd >= 0)
        for route in ("/", "/en/"):
            html = self.pages[route].source.replace(",", ".")
            results = re.findall(r"<dd>([\d.]+)%?</dd>", html.split('class="readout"')[1].split("</dl>")[0])
            self.assertEqual(list(map(float, results)), values[1])
            rows = re.findall(r'data-fill="([\d.]+)%"></i><b>(\d+)%</b>', html)
            self.assertEqual(len(rows), 8)
            counts = [(42, 44), (29, 44), (15, 44), (5, 44),
                      (39, 45), (22, 45), (16, 45), (7, 45)]
            for (fill, label), (hits, total) in zip(rows, counts):
                share = 100 * hits / total
                self.assertAlmostEqual(float(fill), share, delta=.001)
                self.assertEqual(int(label), round(share))
            if route == "/":
                reference = rows
            else:
                self.assertEqual(rows, reference)

    def test_control_lineup(self):
        source = (ROOT / "assets/js/calculator-27.js").read_text(encoding="utf-8")
        groups = re.findall(r"^'([^']+:\d+)'", source, re.MULTILINE)
        self.assertEqual(len(groups), 4)
        prices = {}
        for group in groups:
            for item in group.split("|"):
                name, cost = item.rsplit(":", 1)
                prices[name] = int(cost)
        lineup = ["Z-52", "Sharki", "Gouden Leeuw", "Louisiana", "Großer Kurfürst",
                  "Großer Kurfürst", "Kremlin", "Graf Zeppelin"]
        self.assertEqual(prices["Z-52"], prices["Sharki"])
        self.assertEqual(sum(prices[name] for name in lineup), 132)
