"""Telegram-бот, который отвечает через Claude или ChatGPT.

Все настройки и ключи берутся из файла .env рядом с этим файлом.
Запуск:  python bot.py
"""

import logging
import os
from collections import defaultdict, deque

from dotenv import load_dotenv
from telegram import Update
from telegram.constants import ChatAction
from telegram.ext import (
    Application,
    CommandHandler,
    ContextTypes,
    MessageHandler,
    filters,
)

# --- 1. Читаем настройки из .env -------------------------------------------
load_dotenv()

TELEGRAM_BOT_TOKEN = os.getenv("TELEGRAM_BOT_TOKEN", "")
ALLOWED_USERS = {
    int(user_id)
    for user_id in os.getenv("TELEGRAM_ALLOWED_USERS", "").split(",")
    if user_id.strip()
}

AI_PROVIDER = os.getenv("AI_PROVIDER", "anthropic").lower()
ANTHROPIC_MODEL = os.getenv("ANTHROPIC_MODEL", "claude-sonnet-5-5")
OPENAI_MODEL = os.getenv("OPENAI_MODEL", "gpt-5")

SYSTEM_PROMPT = os.getenv("BOT_SYSTEM_PROMPT", "Ты дружелюбный помощник.")
WELCOME_MESSAGE = os.getenv("BOT_WELCOME_MESSAGE", "Привет! Напиши мне вопрос.")
MAX_TOKENS = int(os.getenv("BOT_MAX_TOKENS", "1024"))
HISTORY_LIMIT = int(os.getenv("BOT_HISTORY_LIMIT", "10"))

logging.basicConfig(
    format="%(asctime)s %(levelname)s %(message)s",
    level=os.getenv("LOG_LEVEL", "INFO"),
)
logger = logging.getLogger("bot")

# --- 2. Память: последние сообщения каждого чата ----------------------------
# Ключ — id чата, значение — список {"role": ..., "content": ...}
history: dict[int, deque] = defaultdict(lambda: deque(maxlen=HISTORY_LIMIT))


# --- 3. Спрашиваем нейросеть -------------------------------------------------
def ask_ai(messages: list[dict]) -> str:
    """Отправляет диалог в выбранную нейросеть и возвращает её ответ."""
    if AI_PROVIDER == "openai":
        from openai import OpenAI

        client = OpenAI()  # ключ берётся из OPENAI_API_KEY
        response = client.chat.completions.create(
            model=OPENAI_MODEL,
            max_completion_tokens=MAX_TOKENS,
            messages=[{"role": "system", "content": SYSTEM_PROMPT}, *messages],
        )
        return response.choices[0].message.content or ""

    from anthropic import Anthropic

    client = Anthropic()  # ключ берётся из ANTHROPIC_API_KEY
    response = client.messages.create(
        model=ANTHROPIC_MODEL,
        max_tokens=MAX_TOKENS,
        system=SYSTEM_PROMPT,
        messages=messages,
    )
    return "".join(block.text for block in response.content if block.type == "text")


# --- 4. Проверка доступа -----------------------------------------------------
def is_allowed(update: Update) -> bool:
    """Пустой список разрешённых = пускаем всех."""
    return not ALLOWED_USERS or update.effective_user.id in ALLOWED_USERS


# --- 5. Обработчики команд и сообщений ---------------------------------------
async def start(update: Update, context: ContextTypes.DEFAULT_TYPE) -> None:
    if not is_allowed(update):
        await update.message.reply_text("Извини, этот бот приватный.")
        return
    history[update.effective_chat.id].clear()
    await update.message.reply_text(WELCOME_MESSAGE)


async def reset(update: Update, context: ContextTypes.DEFAULT_TYPE) -> None:
    if not is_allowed(update):
        return
    history[update.effective_chat.id].clear()
    await update.message.reply_text("Память очищена, начнём заново 🙂")


async def on_message(update: Update, context: ContextTypes.DEFAULT_TYPE) -> None:
    if not is_allowed(update):
        await update.message.reply_text("Извини, этот бот приватный.")
        return

    chat_history = history[update.effective_chat.id]
    chat_history.append({"role": "user", "content": update.message.text})

    # Показываем «печатает...», пока ждём ответ
    await context.bot.send_chat_action(update.effective_chat.id, ChatAction.TYPING)

    try:
        answer = ask_ai(list(chat_history))
    except Exception:
        logger.exception("Ошибка при обращении к ИИ")
        chat_history.pop()
        await update.message.reply_text("Не получилось получить ответ, попробуй ещё раз.")
        return

    chat_history.append({"role": "assistant", "content": answer})
    # У Telegram ограничение 4096 символов на одно сообщение
    for i in range(0, len(answer), 4096):
        await update.message.reply_text(answer[i : i + 4096])


# --- 6. Запуск ---------------------------------------------------------------
def main() -> None:
    if not TELEGRAM_BOT_TOKEN:
        raise SystemExit("Не задан TELEGRAM_BOT_TOKEN в файле .env")

    app = Application.builder().token(TELEGRAM_BOT_TOKEN).build()
    app.add_handler(CommandHandler("start", start))
    app.add_handler(CommandHandler("reset", reset))
    app.add_handler(MessageHandler(filters.TEXT & ~filters.COMMAND, on_message))

    logger.info("Бот запущен (ИИ: %s). Остановить: Ctrl+C", AI_PROVIDER)
    app.run_polling()


if __name__ == "__main__":
    main()
