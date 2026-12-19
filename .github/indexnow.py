"""Send changed sitemap pages only after cPanel serves the committed HTML."""
import json
import os
from pathlib import Path
import re
import subprocess
import time
import urllib.request
import xml.etree.ElementTree as ET

HOST = "infontic.com"
ROOT = f"https://{HOST}/"
KEY = "b5a80bb732724db1ac0b7f053c0b9a71"
KEY_URL = ROOT + KEY + ".txt"


def urls(xml):
    return {e.text for e in ET.fromstring(xml).findall("{*}url/{*}loc")}


def git(*args):
    return subprocess.check_output(["git", *args])


def fetch(url):
    req = urllib.request.Request(url, headers={"User-Agent": "PaperBatch-DeployCheck/1.0"})
    with urllib.request.urlopen(req, timeout=15) as r:
        if r.status != 200 or r.url != url:
            raise ValueError("Unexpected redirect or response")
        return r.read()


def normalize(data):
    return data.replace(b"\r\n", b"\n")


def main():
    before = os.environ["BEFORE"]
    if not re.fullmatch("[a-f0-9]{40}", before):
        raise ValueError("Expected a commit SHA")
    git("merge-base", "--is-ancestor", before, "HEAD")
    changed = set(git("diff", "--name-only", before, "HEAD").decode().splitlines())
    previous = urls(git("show", before + ":sitemap.xml"))
    current = urls(Path("sitemap.xml").read_bytes())
    pages = {}
    for url in sorted(current):
        if not url.startswith(ROOT):
            continue
        path = url[len(ROOT):]
        if not re.fullmatch(r"(?:[a-zA-Z0-9_-]+/)*", path):
            continue
        file = path + "index.html"
        if file in changed or url not in previous:
            pages[url] = normalize(Path(file).read_bytes())
    print("Changed pages:", *pages, sep="\n", flush=True)
    if not pages or os.environ.get("DRY_RUN") == "1":
        return
    deadline = time.monotonic() + 780
    while True:
        try:
            if (fetch(KEY_URL) == KEY.encode() and pages.keys() <= urls(fetch(ROOT + "sitemap.xml"))
                    and all(normalize(fetch(url)) == html for url, html in pages.items())):
                break
        except (OSError, ValueError, ET.ParseError) as exc:
            print("Waiting for live deployment:", exc, flush=True)
        if time.monotonic() >= deadline:
            raise RuntimeError("Live content did not match. Check cPanel sync before rerunning.")
        time.sleep(25)
    body = json.dumps({"host": HOST, "key": KEY, "keyLocation": KEY_URL,
                       "urlList": list(pages)}).encode()
    req = urllib.request.Request("https://www.bing.com/indexnow", data=body,
                                 headers={"Content-Type": "application/json; charset=utf-8"})
    with urllib.request.urlopen(req, timeout=40) as response:
        print("IndexNow HTTP", response.status, "URLs:", len(pages))
        if response.status not in (200, 202) or response.url != req.full_url:
            raise RuntimeError("Unexpected IndexNow response")


if __name__ == "__main__":
    main()
