"""Test rapide avec des données inventées. Besoin : pip install playwright, puis playwright install chromium.
Lancer depuis le dossier Nett :  python tests/test.py"""
import json, threading, http.server, functools, pathlib
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(__file__).resolve().parent.parent
seed = (ROOT / "tests/exemple.json").read_text(encoding="utf-8")
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Quiet, directory=str(ROOT)))
threading.Thread(target=srv.serve_forever, daemon=True).start()
MOCK = """window.__d=JSON.parse(localStorage.getItem('mock')||'null')||SEED;let cb;const snap=()=>({metadata:{fromCache:false},docs:Object.entries(__d).map(([id,v])=>({id,data:()=>v}))});
window.claude={use:async n=>n=='user'?{id:async()=>'u1'}:n=='db'?{doc:p=>({set:async o=>{__d[p.split('/').pop()]=JSON.parse(JSON.stringify(o));localStorage.setItem('mock',JSON.stringify(__d));cb&&cb(snap())}}),collection:()=>({onSnapshot:f=>{cb=f;setTimeout(()=>f(snap()),50)}})}:null}""".replace("SEED", seed)
with sync_playwright() as p:
    b = p.chromium.launch(); c = b.new_context(viewport={"width": 390, "height": 780}, timezone_id="Africa/Dakar"); g = c.new_page(); err = []
    g.on("pageerror", lambda e: err.append(str(e))); g.clock.install(time="2027-01-01T09:00:00Z"); g.add_init_script(MOCK)
    g.goto(f"http://127.0.0.1:{srv.server_port}/index.html"); g.clock.run_for(500)
    f = g.locator("textarea").first; f.fill("Ma tâche"); f.press("Enter"); g.clock.run_for(1200); g.locator(".slab .tick").first.click(); g.clock.run_for(1200)
    day = json.loads(g.evaluate("JSON.stringify(__d['day-2027-01-01'])")); assert day["t"]["0"] == {"t": "Ma tâche", "d": True}, day
    g.locator("nav button").nth(2).click(); g.fill("#profit", "100000"); g.locator("#profit").press("Enter"); g.clock.run_for(1500); g.locator(".btn").click(); g.clock.run_for(1200)
    paid = json.loads(g.evaluate("JSON.stringify(__d['week-2026-12-28'].paid)")); assert sum(paid.values()) == 100000, paid
    g.evaluate("location.hash=''"); g.reload(); g.clock.run_for(900); assert g.locator("textarea").first.input_value() == "Ma tâche"
    assert g.evaluate("document.documentElement.scrollWidth") <= 390 and not err, err
    print("Tout est bon", paid)
