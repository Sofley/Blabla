# Telegram-бот с ИИ (Claude / ChatGPT)

Бот отвечает в Telegram через Claude или ChatGPT и помнит последние сообщения.

## Файлы

| Файл | Что это |
|---|---|
| `bot.py` | Код бота |
| `requirements.txt` | Библиотеки, которые нужно установить |
| `.env.example` | Шаблон настроек (без секретов) |
| `.env` | Ваши настройки и ключи. **Не загружать на GitHub** |

## Запуск на своём компьютере

1. Установить Python 3.11+ с python.org.
2. В папке `telegram_bot` выполнить:
   ```bash
   pip install -r requirements.txt
   cp .env.example .env
   ```
3. Открыть `.env` и вписать `TELEGRAM_BOT_TOKEN`, `ANTHROPIC_API_KEY`
   (и/или `OPENAI_API_KEY`), `TELEGRAM_ALLOWED_USERS`.
4. Запустить:
   ```bash
   python bot.py
   ```
5. Написать боту в Telegram `/start`. Остановить бота: `Ctrl+C`.

Бот работает, пока открыто окно с `python bot.py`.

## Команды бота

- `/start` — приветствие и новый диалог
- `/reset` — забыть историю переписки

## Сменить нейросеть

В `.env`: `AI_PROVIDER=anthropic` (Claude) или `AI_PROVIDER=openai` (ChatGPT).
