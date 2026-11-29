"""Smoke test: opens every screen in headless Chromium, clicks the main
controls and reports JS errors. Screenshots go to /tmp/shots."""
import asyncio
import pathlib
import sys

from playwright.async_api import async_playwright

URL = sys.argv[1] if len(sys.argv) > 1 else "http://localhost:8765/index.html"
SHOTS = pathlib.Path("/tmp/shots")
SHOTS.mkdir(exist_ok=True)


async def main():
    errors = []
    async with async_playwright() as p:
        b = await p.chromium.launch()
        pg = await b.new_page(viewport={"width": 390, "height": 844}, device_scale_factor=1)
        pg.on("pageerror", lambda e: errors.append(f"pageerror: {e}"))
        pg.on("console", lambda m: m.type == "error" and "Failed to load resource" not in m.text and errors.append(f"console: {m.text}"))
        pg.on("response", lambda r: r.status >= 400 and errors.append(f"http {r.status}: {r.url}"))
        await pg.goto(URL)
        await pg.wait_for_timeout(1500)
        await pg.screenshot(path=str(SHOTS / "00-splash.png"))
        await pg.click("[data-act=start]")
        await pg.wait_for_timeout(400)
        await pg.screenshot(path=str(SHOTS / "01-login.png"))
        await pg.fill("#f-name", "Саидахрор")
        await pg.click("[data-act=create]")
        await pg.wait_for_timeout(500)
        await pg.screenshot(path=str(SHOTS / "02-home.png"), full_page=True)

        async def visit(h, name, wait=500):
            await pg.evaluate(f"location.hash = '{h}'")
            await pg.wait_for_timeout(wait)
            await pg.screenshot(path=str(SHOTS / f"{name}.png"))
            txt = await pg.inner_text("#view")
            if "Что-то пошло не так" in txt:
                errors.append(f"screen error on {h}: {txt[:200]}")

        await visit("#lesson/1", "03-lesson")
        await pg.click("[data-act=say][data-l=en]")
        await pg.click("[data-act=tab][data-v=gr]")
        for _ in range(5):
            await pg.click("[data-act=know]")
            await pg.wait_for_timeout(100)
        await pg.screenshot(path=str(SHOTS / "04-lesson-done.png"))
        await visit("#lesson/16", "05-lesson-ruonly")
        await pg.fill("[data-in=note][data-k=en]", "raspberry")
        await visit("#plan", "06-plan")
        await visit("#review", "07-review")
        await visit("#tests", "08-tests")
        await visit("#test/1", "09-test")
        for _ in range(10):
            await pg.click(".opt >> nth=0")
            await pg.wait_for_timeout(80)
            await pg.click("[data-act=next]")
            await pg.wait_for_timeout(80)
        await pg.screenshot(path=str(SHOTS / "10-test-sent.png"))
        await pg.click("[data-act=finish]")
        await visit("#test/5", "11-test-week5")
        await visit("#it", "12-it")
        await visit("#itday/9", "13-itday")
        await pg.click("[data-ch=lang][data-k=js]")
        await visit("#trace", "14-trace")
        for _ in range(12):
            await pg.click("[data-act=next]")
        await pg.screenshot(path=str(SHOTS / "15-trace-end.png"))
        await visit("#sandbox/js", "16-sandbox")
        await pg.click("[data-act=run]")
        await pg.wait_for_timeout(1500)
        out = await pg.inner_text("#out")
        if "Всего: 750 кг" not in out:
            errors.append(f"sandbox js output wrong: {out!r}")
        await pg.fill("#ed", "while(true){}")
        await pg.click("[data-act=run]")
        await pg.wait_for_timeout(6000)
        out = await pg.inner_text("#out")
        if "Остановлено" not in out:
            errors.append(f"infinite loop not stopped: {out!r}")
        await pg.fill("#ed", "const x = ;")
        await pg.click("[data-act=check]")
        await pg.wait_for_timeout(300)
        out = await pg.inner_text("#out")
        if "SyntaxError" not in out:
            errors.append(f"syntax error not caught: {out!r}")
        await pg.screenshot(path=str(SHOTS / "17-sandbox-err.png"))
        await visit("#project", "18-project", 1200)
        frame = pg.frame_locator("#pv")
        intro = await frame.locator("#intro").inner_text()
        if "Меня зовут" not in intro:
            errors.append(f"project preview intro: {intro!r}")
        await frame.locator("#theme-toggle").click()
        await visit("#security", "19-security")
        await pg.click("[data-ch=sec][data-n='1']")
        await visit("#settings", "20-settings")
        await pg.click("[data-act=bg][data-v='3']")
        await pg.click("[data-act=theme][data-v=dark]")
        await pg.wait_for_timeout(200)
        await pg.screenshot(path=str(SHOTS / "21-settings-dark.png"))
        await pg.click("[data-act=theme][data-v=light]")
        await visit("#themes", "22-themes")
        await pg.click("[data-act=pick][data-v=uz]")
        await visit("#home", "23-home-uz")
        await visit("#themes", "22b")
        await pg.click("[data-act=pick][data-v=none]")
        await visit("#avatars", "24-avatars", 800)
        await pg.click("[data-act=pick][data-v=zh1]")
        await visit("#profile", "25-profile")
        await pg.click("[data-act=status] >> nth=2")
        await pg.click("[data-act=backup]")
        await visit("#settings", "26-settings-ar")
        await pg.click("[data-act=ui][data-v=ar]")
        await visit("#home", "27-home-ar")
        await pg.click("#tabbar a >> nth=2")
        await pg.wait_for_timeout(300)
        await visit("#settings", "28")
        await pg.click("[data-act=ui][data-v=ru]")
        await visit("#home", "29-home-final", 600)
        await pg.screenshot(path=str(SHOTS / "29-home-full.png"), full_page=True)
        await b.close()
    print("\n".join(errors) if errors else "OK: no errors")


asyncio.run(main())
