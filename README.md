# LinguaCode

Приложение для Android: 5 языков (EN, TR, AR, ZH + RU/UZ) и 4 языка программирования (Java, Python, C++, JavaScript) за 60 дней, плюс уроки кибербезопасности и проект «сайт-визитка».

## Как выпустить новую версию

1. Изменить код в `www/` или контент в `tools/build_content.py`, затем `npm run content`.
2. Поднять `version` в `package.json` (например, 1.0.0 → 1.0.1).
3. Закоммитить и отправить в ветку `linguacode`.

GitHub Actions соберёт APK и опубликует релиз с тегом `lc-v1.0.1`. Если версия в `package.json` не менялась, сборка пропускается. Приложение на телефоне само увидит новую версию и предложит скачать её.

**Только контент** (слова, задания, цитаты): достаточно поднять `VERSION` в `tools/build_content.py`, выполнить `npm run content` и закоммитить в `linguacode` — приложение подтянет `www/data/content.json` без переустановки.

## Локально

```
npm install
npm run content && npm run fonts
python3 -m http.server -d www 8765   # открыть http://localhost:8765
npx cap sync android                 # затем открыть android/ в Android Studio
```

## Подпись

APK подписывается ключом из Secrets репозитория: `LC_KEYSTORE_BASE64`, `LC_KEYSTORE_PASSWORD`, `LC_KEY_ALIAS` (если их нет — `NEXUS_*`). Ключ в репозиторий не кладётся. Обновление ставится поверх, только если ключ тот же.
