"""Pre-records pronunciation audio with Piper neural voices (open source, offline).

Runs in GitHub Actions before the APK is built (the voices are downloaded
from Hugging Face there). For every word and sentence in content.json it
writes www/audio/<hash>.ogg; the app plays these files and falls back to the
phone's own speech engine for anything missing.

The hash must match speechKey() in www/js/services.js.
"""
import io
import json
import pathlib
import re
import subprocess
import sys
import tempfile
import wave

ROOT = pathlib.Path(__file__).resolve().parent.parent
CONTENT = ROOT / "www" / "data" / "content.json"
OUT = ROOT / "www" / "audio"
MODELS = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT / ".voices"

# First voice that downloads is used.
VOICES = {
    "en": ["en_US-lessac-medium", "en_US-amy-medium"],
    "tr": ["tr_TR-fahrettin-medium", "tr_TR-dfki-medium"],
    "ar": ["ar_JO-kareem-medium", "ar_JO-kareem-low"],
    "zh": ["zh_CN-xiao_ya-medium", "zh_CN-chaowen-medium", "zh_CN-huayan-medium"],
    "ru": ["ru_RU-irina-medium", "ru_RU-dmitri-medium", "ru_RU-denis-medium"],
}


WORD_LANGS = ("en", "tr", "ar", "zh")


def speech_text(text: str) -> str:
    """Same rule as speechText() in services.js."""
    t = str(text).strip()
    if not re.search(r"[.!?。！？؟]$", t):
        t = re.split(r"/|,|،", t)[0].strip()
    return t


def speech_key(lang: str, text: str) -> str:
    """FNV-1a 32-bit over UTF-8 of 'lang|text', as 8 hex chars."""
    h = 0x811C9DC5
    for b in f"{lang}|{text}".encode("utf-8"):
        h ^= b
        h = (h * 0x01000193) & 0xFFFFFFFF
    return f"{h:08x}"


def collect(content: dict) -> dict:
    items = {k: set() for k in VOICES}

    def add(lang, text):
        if lang in items and text:
            t = speech_text(text)
            if t:
                items[lang].add(t)

    # Russian narration for the Scratch lessons only (word cards are not voiced in Russian).
    sc = content.get("scratch") or {}
    if sc:
        items["ru"].add(speech_text(sc["intro"]["text"]))
        for k in sc["concepts"]:
            items["ru"].add(speech_text(k["text"]))
    for wk in content["weeks"]:
        for lang, g in (wk.get("gram") or {}).items():
            for e in g["ex"]:
                add(lang, e["t"])
        for d in wk["days"]:
            for x in d["words"]:
                for lang in WORD_LANGS:
                    add(lang, x.get(lang))
                for e in (x.get("use") or {}).values():
                    for lang in WORD_LANGS:
                        add(lang, e.get(lang))
            for e in d.get("examples", []):
                for lang in WORD_LANGS:
                    add(lang, e.get(lang))
    return items


PROBE = {"en": "Hello.", "tr": "Merhaba.", "ar": "مرحبا.", "zh": "你好。", "ru": "Привет."}


def produces_audio(voice, text):
    buf = io.BytesIO()
    try:
        with wave.open(buf, "wb") as wf:
            voice.synthesize_wav(text, wf)
        return len(buf.getvalue()) > 1000
    except Exception as e:
        print(f"    probe failed: {e}")
        return False


def load_voice(lang):
    from piper import PiperVoice
    from piper.download_voices import download_voice

    MODELS.mkdir(parents=True, exist_ok=True)
    for name in VOICES[lang]:
        try:
            download_voice(name, MODELS)
            voice = PiperVoice.load(MODELS / f"{name}.onnx", download_dir=MODELS)
        except Exception as e:  # try the next candidate
            print(f"  {name}: {e}")
            continue
        if produces_audio(voice, PROBE[lang]):
            print(f"  using {name}")
            return name, voice
        print(f"  {name}: no audio, trying the next voice")
    return None, None


def main():
    content = json.loads(CONTENT.read_text(encoding="utf-8"))
    items = collect(content)
    OUT.mkdir(parents=True, exist_ok=True)
    index = {"voices": {}, "files": []}
    for lang, texts in items.items():
        todo = [(t, OUT / f"{speech_key(lang, t)}.ogg") for t in sorted(texts)]
        missing = [x for x in todo if not x[1].exists()]
        print(f"{lang}: {len(texts)} phrases, {len(missing)} to record")
        name = None
        if missing:
            name, voice = load_voice(lang)
            if not voice:
                print(f"  no voice for {lang}; the phone's speech engine will be used")
                continue
            with tempfile.TemporaryDirectory() as tmp:
                for text, path in missing:
                    wav_path = pathlib.Path(tmp) / "x.wav"
                    try:
                        with wave.open(str(wav_path), "wb") as wf:
                            voice.synthesize_wav(text, wf)
                        subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", str(wav_path),
                                        "-ac", "1", "-c:a", "libopus", "-b:a", "28k", str(path)], check=True)
                    except Exception as e:
                        print(f"  failed: {text!r}: {e}")
        index["voices"][lang] = name or "cached"
        index["files"] += [p.stem for _, p in todo if p.exists()]
    index["files"].sort()
    (OUT / "index.json").write_text(json.dumps(index), encoding="utf-8")
    size = sum(p.stat().st_size for p in OUT.glob("*.ogg"))
    print(f"audio: {len(index['files'])} files, {size / 1e6:.1f} MB")


if __name__ == "__main__":
    main()
