"""Offline publication checks. Do not log matched credentials."""
import re
import unittest
from test_site import Page, ROOT

SECRET = re.compile(
    rb"(?<!\w)(?:github_pat_[A-Za-z0-9_]{60,}|gh[pousr]_[A-Za-z0-9]{36,}"
    rb"|AIza[0-9A-Za-z_-]{35}|AKIA[A-Z0-9]{16})"
    rb"|-----BEGIN (?:OPENSSH |RSA |EC |ENCRYPTED )?PRIVATE KEY-----"
)


class SecurityTest(unittest.TestCase):
    def test_public_files(self):
        for path in ROOT.rglob("*"):
            if ".git" in path.parts or not path.is_file():
                continue
            with self.subTest(file=path.relative_to(ROOT)):
                self.assertFalse(path.name == ".env" or path.name.startswith(".env."))
                if path.suffix not in {".png", ".woff2", ".webp", ".jpg", ".pyc"}:
                    self.assertFalse(bool(SECRET.search(path.read_bytes())), "Possible credential")

    def test_browser_policy(self):
        for path in ROOT.rglob("*.html"):
            if path.name in {"google298b3a4774992c99.html", "yandex_8a59f5874d14fa97.html"}:
                continue
            with self.subTest(file=path.relative_to(ROOT)):
                page = Page(path)
                policy = next(a["content"] for t, a in page.tags
                              if t == "meta" and a.get("http-equiv") == "Content-Security-Policy")
                rules = {rule.strip() for rule in policy.split(";")}
                for rule in ("default-src 'none'", "script-src 'self'", "style-src 'self'",
                             "connect-src 'self'", "base-uri 'none'", "form-action 'none'"):
                    self.assertIn(rule, rules)
                self.assertTrue(any(t == "meta" and a.get("name") == "referrer" and
                                    a.get("content") == "strict-origin-when-cross-origin"
                                    for t, a in page.tags))
                for tag, attrs in page.tags:
                    self.assertFalse(any(k.startswith("on") or k == "style" for k in attrs))
                    if tag == "script" and attrs.get("type") != "application/ld+json":
                        self.assertTrue(attrs.get("src", "").startswith("/assets/js/"))
