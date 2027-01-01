"""Test : préparer demain, reprendre une tâche, passage à minuit, annuler, notes de vie. Données inventées.
Lancer depuis le dossier Nett :  python tests/test_jour.py [dossier pour les images]"""
import json, sys, threading, http.server, functools, pathlib
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(__file__).resolve().parent.parent
SHOT = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else None
data = json.loads((ROOT / "tests/exemple.json").read_text(encoding="utf-8"))
data["later"] = {"i1": {"t": "Apprendre à nager"}}
data["day-2026-12-30"] = {"t": {"0": {"t": "Vieille tâche"}}}
data["habits"] = {"h1": {"n": "Boire de l’eau", "o": 1}}
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Quiet, directory=str(ROOT)))
threading.Thread(target=srv.serve_forever, daemon=True).start()
MOCK = """window.__d=JSON.parse(localStorage.getItem('mock')||'null')||SEED;let cb;const snap=()=>({metadata:{fromCache:false},docs:Object.entries(__d).map(([id,v])=>({id,data:()=>v}))});
window.claude={use:async n=>localStorage.getItem('down')?null:n=='user'?{id:async()=>'u1'}:n=='db'?{doc:p=>({set:async o=>{__d[p.split('/').pop()]=JSON.parse(JSON.stringify(o));localStorage.setItem('mock',JSON.stringify(__d));cb&&cb(snap())}}),collection:()=>({onSnapshot:f=>{cb=f;setTimeout(()=>f(snap()),50)}})}:null}""".replace("SEED", json.dumps(data))
with sync_playwright() as p:
    b = p.chromium.launch(); g = b.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2, timezone_id="Africa/Dakar").new_page(); g.set_default_timeout(4000); err = []
    g.on("pageerror", lambda e: err.append(str(e))); g.clock.install(time="2027-01-01T09:00:00Z"); g.add_init_script(MOCK)
    run = lambda n=1200: g.clock.run_for(n)
    db = lambda k: json.loads(g.evaluate("k=>JSON.stringify(__d[k]??null)", k))
    go = lambda h: (g.evaluate("h=>location.hash=h", h), g.wait_for_timeout(50), run(300))
    fits = lambda: g.evaluate("(m=>document.documentElement.scrollWidth<=390&&m.scrollWidth<=m.clientWidth)(document.querySelector('main'))")
    def shot(n):
        if SHOT: SHOT.mkdir(exist_ok=True, parents=True); g.screenshot(path=str(SHOT / f"{n}.png"))
    def task(i, x): f = g.locator("textarea").nth(i); f.fill(x); f.press("Enter"); run(600)
    title = lambda: g.locator("h1").inner_text()
    demain = g.locator(".btn", has_text="Mes 3 tâches de demain")
    g.goto(f"http://127.0.0.1:{srv.server_port}/index.html"); run()
    # une tâche pas faite avant-hier est proposée ; une touche suffit ; elle n'est plus proposée
    assert g.locator(".left button").all_inner_texts() == ["Vieille tâche\nReprendre"]; assert demain.count() == 0
    g.locator(".left button").click(); run(); assert db("day-2027-01-01")["t"] == {"0": {"t": "Vieille tâche"}}; assert db("day-2026-12-30")["t"]["0"] == {"t": "Vieille tâche", "m": "2027-01-01"}; assert g.locator(".left").count() == 0
    task(1, "Photos <b>du savon</b>"); task(2, "Appeler le livreur"); g.locator(".slab .tick").nth(2).click(); run()
    # une coche vide tant que l'habitude n'est pas faite
    assert g.locator(".hab .chk svg").first.evaluate("e=>getComputedStyle(e).opacity") == "0"; g.locator(".hab button").first.click(); run(); assert g.locator(".hab .chk svg").first.evaluate("e=>getComputedStyle(e).opacity") == "1"
    # le soir : préparer demain
    g.clock.run_for(11 * 3600 * 1000); g.evaluate("location.hash='x'"); g.wait_for_timeout(50); run(); g.evaluate("document.querySelector('main').scrollTop=0"); shot("soir"); assert fits(); demain.click(); run()
    assert title().split() == ["Samedi", "2", "janvier"]; assert g.locator(".left button span").all_inner_texts() == ["Vieille tâche", "Photos <b>du savon</b>"]; shot("demain"); assert fits()
    g.emulate_media(color_scheme="dark"); g.wait_for_timeout(400); assert g.locator(".slab").first.evaluate("e=>getComputedStyle(e).backgroundColor") == "rgb(15, 26, 19)"; shot("demain-sombre"); g.emulate_media(color_scheme="light")
    g.locator(".left button").nth(1).click(); run(); assert db("day-2027-01-02")["t"]["0"]["t"] == "Photos <b>du savon</b>"; assert db("day-2027-01-01")["t"]["1"]["m"] == "2027-01-02"
    task(1, "B"); task(2, "C"); assert g.locator(".left").count() == 0  # 3 places prises : jamais une 4e
    g.locator(".mid").click(); run(); assert title().split()[0] == "Vendredi"
    # l'application reste ouverte la nuit : au matin elle montre le nouveau jour
    g.clock.run_for(12 * 3600 * 1000); assert title().split() == ["Samedi", "2", "janvier"], title(); assert g.locator("textarea").first.input_value() == "Photos <b>du savon</b>"
    # si on écrit à minuit, la saisie reste sur le bon jour
    g.clock.run_for(15 * 3600 * 1000); f = g.locator("textarea").nth(1); f.fill("Écrit à minuit"); g.clock.run_for(60 * 60 * 1000 * 3); assert f.input_value() == "Écrit à minuit"; f.press("Enter"); run(); assert db("day-2027-01-02")["t"]["1"]["t"] == "Écrit à minuit"; assert title().split()[0] == "Dimanche"
    # annuler : plus tard, coffre (même un mois sans règle à lui), sortie, habitude
    go("objectifs"); g.locator("[data-a=del]").click(); run(); assert db("later") == {}; shot("annuler"); g.locator("[data-a=undo]").click(); run(); assert db("later") == data["later"]
    g.locator("[data-a=del]").click(); run(9000); assert g.locator(".undo").count() == 0 and db("later") == {}
    go("argent"); [g.locator("[data-a=wk][data-v='1']").click() for _ in range(6)]; g.locator("details summary").click(); g.locator("[data-a=hide]").nth(1).click(); run(); assert db("rule-2027-02")["shop"] == 0 and db("pots")["shop"]["x"]
    g.locator("[data-a=undo]").click(); run(); assert db("pots") == data["pots"] and db("rule-2027-02") == data["rule-2027-01"], db("rule-2027-02")
    g.locator("[data-a=out]").nth(1).click(); g.fill("#outamt", "5000"); g.locator("[data-f=out] button").click(); run(); wk = "week-2026-12-28"; assert db(wk)["out"]["shop"] == 5000; g.locator("[data-a=undo]").click(); run(); assert not db(wk)["out"].get("shop")
    go("habitudes"); g.locator("[data-a=ohab]").click(); g.locator("[data-a=harch]").click(); run(); assert db("habits")["h1"]["x"]; g.locator("[data-a=undo]").click(); run(); assert db("habits") == data["habits"]
    # note de vie : 5 se donne en touchant le rond
    go("moi"); r = g.locator("#d0"); assert r.input_value() == "5" and g.locator("#v0").inner_text() == "–"; w = r.bounding_box(); r.click(position={"x": 8 + (w["width"] - 16) * 4 / 9, "y": w["height"] / 2}); run(); assert db("month-2027-01")["n"] == {"0": 5}, db("month-2027-01"); assert g.locator("#v0").inner_text() == "5"; assert db("month-2027-01")["g"] == data["month-2027-01"]["g"]
    # sans base : c'est dit en haut, sur chaque page
    g.evaluate("localStorage.setItem('down',1)"); go(""); g.reload(); run(); assert "sur cet appareil" in g.locator("#net").inner_text(); assert fits()
    assert not err, err
    print("Jour : tout est bon")
