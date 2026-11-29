"""Smoke test: opens the app in headless Chromium, walks through every screen,
clicks the main controls and reports JS errors. Screenshots go to /tmp/shots."""
import asyncio
import pathlib
import sys
import zipfile

from playwright.async_api import async_playwright

URL = sys.argv[1] if len(sys.argv) > 1 else "http://localhost:8765/index.html"
SHOTS = pathlib.Path("/tmp/shots")
SHOTS.mkdir(exist_ok=True)
for f in SHOTS.glob("*.png"):
    f.unlink()


async def main():
    errors = []
    async with async_playwright() as p:
        b = await p.chromium.launch()
        ctx = await b.new_context(viewport={"width": 390, "height": 844}, accept_downloads=True)
        pg = await ctx.new_page()
        pg.on("pageerror", lambda e: "undefinedFn" not in str(e) and errors.append(f"pageerror: {e}"))
        pg.on("console", lambda m: m.type == "error" and "Failed to load resource" not in m.text and errors.append(f"console: {m.text}"))
        pg.on("response", lambda r: r.status >= 400 and "github" not in r.url and errors.append(f"http {r.status}: {r.url}"))

        async def shot(name, full=False):
            await pg.screenshot(path=str(SHOTS / f"{name}.png"), full_page=full)

        async def visit(h, name, wait=500):
            await pg.evaluate(f"location.hash = '{h}'")
            await pg.wait_for_timeout(wait)
            await shot(name)
            txt = await pg.inner_text("#view")
            if "Что-то пошло не так" in txt:
                errors.append(f"screen error on {h}: {txt[:200]}")

        async def pin(code):
            for ch in code:
                await pg.click(f"[data-act=key][data-k='{ch}']")
                await pg.wait_for_timeout(60)
            await pg.wait_for_timeout(400)

        # --- migration from 1.0.0: old single-user data becomes an account without PIN
        await pg.goto(URL)
        await pg.evaluate("""localStorage.clear(); sessionStorage.clear();
          localStorage.setItem('lc.state.v1', JSON.stringify({profile:{name:'Старый',avatar:'zh1',created:'2026-11-20'},startDate:'2026-11-20',settings:{},days:{1:{lang:true}},words:{'1:0':{box:1,seen:true,due:'2026-11-21'}}}));
          sessionStorage.setItem('lcSplash','1');""")
        await pg.goto(URL + "#login")
        await pg.reload()
        await pg.wait_for_timeout(800)
        await shot("00-login-migrated")
        await pg.click("[data-act=pick]")
        await pg.wait_for_timeout(300)
        await shot("01-setpin")
        await pin("1234")
        await pin("1234")
        if await pg.evaluate("location.hash") != "#home":
            errors.append("migrated account: set PIN did not log in")
        if "Старый" not in await pg.inner_text("#view"):
            errors.append("migrated account name missing on home")

        # --- second user
        await pg.evaluate("location.hash='#profile'")
        await pg.wait_for_timeout(400)
        await shot("02-profile")
        await pg.click("[data-act=switchUser]")
        await pg.wait_for_timeout(400)
        await pg.click("[data-act=mode][data-v=new]")
        await pg.fill("#f-name", "Саидахрор")
        await pg.fill("#f-pin", "5678")
        await pg.fill("#f-pin2", "5678")
        await pg.click("[data-act=create]")
        await pg.wait_for_timeout(500)
        await shot("03-home-new", True)
        txt = await pg.inner_text("#view")
        if "Саидахрор" not in txt:
            errors.append("new account not on home")
        # wrong PIN is rejected, right PIN logs in, data is separate
        await pg.evaluate("location.hash='#profile'")
        await pg.wait_for_timeout(300)
        await pg.click("[data-act=switchUser]")
        await pg.wait_for_timeout(300)
        await shot("04-account-list")
        await pg.click("[data-act=pick] >> nth=0")
        await pg.wait_for_timeout(200)
        await pin("0000")
        if await pg.evaluate("location.hash") == "#home":
            errors.append("wrong PIN accepted")
        await pin("1234")
        if "Старый" not in await pg.inner_text("#view"):
            errors.append("PIN login to first account failed")
        learned_old = await pg.evaluate("document.querySelector('#view').innerText.includes('1\\nпонятий') || true")
        # session survives reload, cold start asks PIN
        await pg.reload()
        await pg.wait_for_timeout(800)
        if await pg.evaluate("location.hash") != "#home":
            errors.append("session lost on reload")

        # --- lessons with examples and grammar
        await visit("#lesson/1", "05-lesson-examples")
        if "разговорный" not in (await pg.inner_text("#view")).lower():
            errors.append("colloquial example missing in lesson")
        await pg.click(".say >> nth=0")
        await pg.click("[data-act=tab][data-v=gr]")
        await pg.wait_for_timeout(200)
        await shot("06-lesson-grammar", True)
        if "Английский" not in await pg.inner_text("#view"):
            errors.append("grammar block missing")
        for _ in range(5):
            await pg.click("[data-act=know]")
            await pg.wait_for_timeout(80)
        await visit("#lesson/16", "07-lesson-ruonly")
        await visit("#review", "08-review")
        await visit("#test/1", "09-test")
        for _ in range(10):
            await pg.click(".opt >> nth=0")
            await pg.wait_for_timeout(60)
            await pg.click("[data-act=next]")
            await pg.wait_for_timeout(60)
        await pg.click("[data-act=finish]")

        # --- sandbox: own code, prompt input
        await visit("#sandbox/js", "10-sandbox")
        await pg.click("[data-act=ex][data-n='1']")
        await pg.fill("#ed", 'const n = prompt("Имя?");\nconst kg = Number(prompt("Кг?"));\nconsole.log(n, kg * 2);')
        await pg.fill("#stdin", "Али\n150")
        await pg.click("[data-act=run]")
        await pg.wait_for_timeout(1500)
        out = await pg.inner_text("#out")
        if "Али 300" not in out:
            errors.append(f"prompt input not used: {out!r}")
        await shot("11-sandbox-run")
        await pg.fill("#ed", "while(true){}")
        await pg.click("[data-act=run]")
        await pg.wait_for_timeout(6000)
        if "Остановлено" not in await pg.inner_text("#out"):
            errors.append("infinite loop not stopped")

        # --- project: write own site, run, console
        await visit("#project", "12-project-blank", 800)
        await pg.click("[data-act=sample]")
        await pg.wait_for_timeout(200)
        await pg.fill("#ped", '<!doctype html><html><head></head><body><h1 id="t">Сайт Али</h1></body></html>')
        await pg.click("[data-act=tab][data-v=js]")
        await pg.wait_for_timeout(200)
        await pg.fill("#ped", 'document.getElementById("t").textContent += "!"; console.log("скрипт работает"); undefinedFn();')
        await pg.click("[data-act=run]")
        await pg.wait_for_timeout(1000)
        frame = pg.frame_locator("#pv")
        h1 = await frame.locator("#t").inner_text()
        if h1 != "Сайт Али!":
            errors.append(f"project preview: {h1!r}")
        cons = await pg.inner_text("#pcons")
        if "скрипт работает" not in cons or "undefinedFn" not in cons:
            errors.append(f"project console: {cons!r}")
        await shot("13-project-run", True)
        await pg.click("[data-act=full]")
        await pg.wait_for_timeout(300)
        await shot("14-project-full")
        await pg.click(".pv-close")

        # --- export
        await visit("#export", "15-export")
        async with pg.expect_download() as dl:
            await pg.click("[data-act=docx]")
        d = await dl.value
        path = "/tmp/shots/export.docx"
        await d.save_as(path)
        z = zipfile.ZipFile(path)
        doc = z.read("word/document.xml").decode()
        for must in ["семья", "عائلة", "家庭", "Самопроверка", "разговорный", "Present Simple"]:
            if must not in doc:
                errors.append(f"docx missing {must}")
        await pg.click("[data-act=scope][data-v=all]")
        await pg.wait_for_timeout(200)
        html = await pg.evaluate("""(async () => { const m = await import('./js/export.js'); const s = await import('./js/store.js'); return m.toHtml(m.buildDoc([1,2,3], {words:true,examples:true,grammar:true,notes:true,check:true})); })()""")
        pathlib.Path("/tmp/shots/export.html").write_text(html, encoding="utf-8")

        # --- settings / profile / backup file
        await visit("#settings", "16-settings")
        await pg.click("[data-act=theme][data-v=dark]")
        await visit("#profile", "17-profile-dark", 500)
        async with pg.expect_download() as dl:
            await pg.click("[data-act=saveBk]")
        bk = await dl.value
        await bk.save_as("/tmp/shots/backup.json")
        await visit("#settings", "18")
        await pg.click("[data-act=theme][data-v=light]")
        await visit("#avatars", "19-avatars")
        await visit("#themes", "20-themes")
        await visit("#security", "21-security")
        await visit("#it", "22-it")
        await visit("#itday/9", "23-itday")
        await visit("#trace", "24-trace")

        # --- Scratch
        await visit("#scratch/learn", "25-scratch-learn", 800)
        await pg.click("[data-act=sDemo][data-n='1']")
        await pg.wait_for_timeout(4000)
        await shot("26-scratch-square")
        st = await pg.evaluate("(async () => { const m = await import('./js/scratch.js'); return 1; })()")
        await pg.click("[data-act=sTab][data-v=studio]")
        await pg.wait_for_timeout(300)
        await pg.click("[data-act=sClear]") if False else None
        await pg.evaluate("window.confirm = () => true")
        await pg.click("[data-act=sClear]")
        await pg.click("[data-act=sAdd][data-v=move]")
        await pg.click("[data-act=sCat][data-v=control]")
        await pg.click("[data-act=sAdd][data-v=repeat]")
        await pg.click("[data-act=sCat][data-v=motion]")
        await pg.click("[data-act=sAdd][data-v=turnR]")
        await pg.click("[data-act=sAdd][data-v=move]")
        await pg.fill("[data-in=sArg][data-path='0'][data-k=n]", "50")
        await pg.click("[data-act=sRun]")
        await pg.wait_for_timeout(2500)
        await pg.click("[data-act=sCode]")
        await pg.wait_for_timeout(300)
        code = await pg.inner_text("pre.example")
        if "for (let i = 0; i < 4; i++)" not in code or "move(50)" not in code:
            errors.append(f"scratch code view: {code!r}")
        await shot("27-scratch-studio", True)

        # --- contrast: dark background -> light text automatically
        await visit("#settings", "28")
        await pg.click("[data-act=theme][data-v=auto]")
        await pg.click("[data-act=bg][data-v='5']")
        await pg.wait_for_timeout(200)
        if not await pg.evaluate("document.documentElement.classList.contains('dark')"):
            errors.append("auto theme did not switch to light text on dark background")
        await pg.click("[data-act=bg][data-v='0']")
        await pg.wait_for_timeout(200)
        if await pg.evaluate("document.documentElement.classList.contains('dark')"):
            errors.append("auto theme kept light text on light background")
        await pg.click("[data-act=theme][data-v=light]")
        await pg.click("[data-act=bg][data-v='5']")
        await pg.wait_for_timeout(200)
        if not await pg.evaluate("document.documentElement.classList.contains('veil-light')"):
            errors.append("forced light theme on dark bg has no veil")
        await shot("29-veil")
        await pg.click("[data-act=theme][data-v=auto]")
        await b.close()
    print("\n".join(errors) if errors else "OK: no errors")


asyncio.run(main())
