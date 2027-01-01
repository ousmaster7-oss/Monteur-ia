"""Test des autres habitudes et du mode sans réseau, avec des données inventées.
Lancer depuis le dossier Nett :  python tests/test_habitudes.py [dossier pour les images]"""
import json, sys, threading, http.server, functools, pathlib
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(__file__).resolve().parent.parent
SHOT = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else None
data = json.loads((ROOT / "tests/exemple.json").read_text(encoding="utf-8"))
data["day-2026-12-31"] = {"t": {"0": {"t": "Ancienne tâche", "d": True}}, "h": {"0": True, "2": True}}
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Quiet, directory=str(ROOT)))
threading.Thread(target=srv.serve_forever, daemon=True).start()
# 'down' = null : la base ne répond pas à l'ouverture ; 'down' = put : l'envoi échoue
MOCK = """window.__d=JSON.parse(localStorage.getItem('mock')||'null')||SEED;let cb;const snap=()=>({metadata:{fromCache:false},docs:Object.entries(__d).map(([id,v])=>({id,data:()=>v}))}),down=()=>localStorage.getItem('down');
window.claude={use:async n=>down()=='null'?null:n=='user'?{id:async()=>'u1'}:n=='db'?{doc:p=>({set:async o=>{if(down())throw Error('offline');__d[p.split('/').pop()]=JSON.parse(JSON.stringify(o));localStorage.setItem('mock',JSON.stringify(__d));cb&&cb(snap())}}),collection:()=>({onSnapshot:f=>{cb=f;setTimeout(()=>f(snap()),50)}})}:null}""".replace("SEED", json.dumps(data))
with sync_playwright() as p:
    b = p.chromium.launch(); c = b.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2, timezone_id="Africa/Dakar"); g = c.new_page(); g.set_default_timeout(4000); err = []
    g.on("pageerror", lambda e: err.append(str(e))); g.clock.install(time="2027-01-01T09:00:00Z"); g.add_init_script(MOCK)  # un vendredi
    run = lambda n=1200: g.clock.run_for(n)
    db = lambda k: json.loads(g.evaluate("k=>JSON.stringify(__d[k]??null)", k))
    names = lambda: g.locator(".chks .row").all_inner_texts()
    go = lambda h: (g.evaluate("h=>location.hash=h", h), g.wait_for_timeout(50), run(300))
    def shot(n):
        if SHOT: SHOT.mkdir(exist_ok=True, parents=True); g.screenshot(path=str(SHOT / f"{n}.png"))
    def fits(w):
        assert g.evaluate("document.documentElement.scrollWidth") <= 390, w
        bad = g.evaluate("""()=>{const m=document.querySelector('main');const o=[...m.querySelectorAll('*')].filter(e=>!e.closest('svg')&&e.getBoundingClientRect().right>391).map(e=>e.className||e.tagName);
          const s=[...m.querySelectorAll('.chks button,.hcard button,.hd button,.row button')].filter(e=>{const r=e.getBoundingClientRect();return r.height<43.5}).map(e=>e.textContent);return m.scrollWidth>m.clientWidth?['main']:[...o,...s]}""")
        assert not bad, (w, bad)
    g.goto(f"http://127.0.0.1:{srv.server_port}/index.html"); run()
    old = {k: db(k) for k in data}
    shot("1-vide")
    # ajouter plusieurs d'un coup, avec un nom piégé
    g.locator(".hd button").click(); g.fill("#newhab", "boire de l’eau, ranger, étirements du matin et du soir avant de dormir,<img src=x onerror=alert(1)>"); g.locator("[data-f=hab] button").click(); run()
    H = db("habits"); ids = sorted(H, key=lambda k: H[k]["o"]); assert [H[i]["n"] for i in ids] == ["Boire de l’eau", "Ranger", "Étirements du matin et du soir avant de dormir", "<img src=x onerror=alert(1)>"], H
    assert g.locator("main img").count() == 0
    # renommer, puis jours : la 2e seulement du lundi au jeudi (on retire V S D)
    g.locator("[data-a=ohab]").nth(1).click(); g.fill("#hn", "Ranger la chambre"); g.locator("#hn").press("Enter"); run()
    for d in (4, 5, 6): g.locator(".days button").nth(d).click()
    run(); shot("2-modifier"); fits("modifier"); assert db("habits")[ids[1]]["d"] == [0, 1, 2, 3]
    # le dernier jour ne peut pas être retiré ; tous les jours = « chaque jour »
    for d in (0, 1, 2, 3): g.locator(".days button").nth(d).click()
    run(); assert db("habits")[ids[1]]["d"] == [3]
    for d in (0, 1, 2, 4, 5, 6): g.locator(".days button").nth(d).click()
    run(); assert "d" not in db("habits")[ids[1]]
    for d in (4, 5, 6): g.locator(".days button").nth(d).click()
    # ranger et archiver
    g.locator(".acts button", has_text="Monter").click(); run(); H = db("habits"); assert sorted(H, key=lambda k: H[k]["o"])[:2] == [ids[1], ids[0]]
    g.locator("[data-a=ohab]", has_text="<img").click(); g.locator("[data-a=harch]").click(); run(); assert db("habits")[ids[3]]["x"] == "2027-01-01"; fits("archive")
    # aujourd'hui vendredi : pas « Ranger la chambre » ; jeudi : oui
    go("objectifs"); go(""); assert names() == ["Boire de l’eau", "Étirements du matin et du soir avant de dormir"], names()
    g.locator(".chks .row").first.click(); run(); assert db("day-2027-01-01")["h"] == {ids[0]: True}; fits("aujourd'hui")
    g.locator(".week button").nth(3).click(); run(); assert names()[0] == "Ranger la chambre"
    g.locator(".chks .row").first.click(); run(); assert db("day-2026-12-31")["h"] == {"0": True, "2": True, ids[1]: True}
    assert db("day-2026-12-31")["t"] == data["day-2026-12-31"]["t"]
    assert all(db(k) == old[k] for k in old if k != "day-2026-12-31"), "anciennes données modifiées"
    # archivée mais cochée ce jour-là : elle reste visible ce jour-là
    go("habitudes"); g.locator("[data-a=ohab]", has_text="Ranger").click(); g.locator("[data-a=harch]").click(); run(); go(""); assert names()[-1] == "Ranger la chambre"
    go("habitudes"); g.locator(".row", has_text="Ranger").locator("[data-a=hback]").click(); run(); assert "x" not in db("habits")[ids[1]]
    # l'envoi échoue : gardé, même après rechargement, puis envoyé
    go(''); g.reload(); run(); g.evaluate("localStorage.setItem('down','put')"); g.locator(".chks .row").nth(1).click(); run(); assert ids[2] not in db("day-2027-01-01")["h"]
    g.reload(); run(); assert g.locator(".chks .row").nth(1).get_attribute("aria-pressed") == "true"
    g.evaluate("localStorage.removeItem('down')"); run(8000); assert db("day-2027-01-01")["h"][ids[2]] is True
    # la base ne répond pas du tout à l'ouverture : rien ne se perd
    g.evaluate("localStorage.setItem('down','null')"); g.reload(); run(); f = g.locator("textarea").first; f.fill("Écrit sans réseau"); f.press("Enter"); run()
    g.reload(); run(); assert g.locator("textarea").first.input_value() == "Écrit sans réseau"
    g.evaluate("localStorage.removeItem('down')"); g.reload(); run(3000); assert db("day-2027-01-01")["t"]["0"]["t"] == "Écrit sans réseau"
    # clair, sombre, grande écriture, 3 langues
    for th in ("light", "dark"):
        g.emulate_media(color_scheme=th); go("habitudes"); g.locator("[data-a=ohab]").first.click(); run(300); shot(f"3-habitudes-{th}"); fits(th); g.evaluate("document.querySelector('main').scrollTop=9999"); shot(f"6-bas-{th}"); g.locator("[data-a=ohab][aria-expanded=true]").click()
        go(""); g.locator(".chks").scroll_into_view_if_needed(); g.evaluate("document.querySelector('main').scrollTop=330"); shot(f"4-aujourdhui-{th}"); fits(th)
    for lang in ("fr", "wo", "wo2", "en"):
        go("reglages"); g.locator(f"[data-k=lang][data-v={lang}]").click(); g.locator("[data-k=size][data-v='1.3']").click(); run(); fits("réglages " + lang)
        go("habitudes"); g.locator("[data-a=ohab]").first.click(); run(300); fits("grand " + lang); shot(f"5-grand-{lang}"); g.locator("[data-a=ohab][aria-expanded=true]").click(); [(go(h), fits(f"grand {h} {lang}"), shot(f"7-{lang}-{h or 'jour'}")) for h in ("objectifs", "argent", "moi", "")]
    assert not err, err
    print("Habitudes : tout est bon")
