"""Generate bundled Egyptian Arabic male voice assets (Microsoft Shakir, ar-EG).

Run from the repository root:
    python scripts/generate_voice_assets.py

Requires: pip install edge-tts
The generated MP3 files are committed in frontend/public/audio so the website
speaks consistent Egyptian Arabic with a male voice on every device, even when
the browser has no Arabic voice or only a female one.
"""

from __future__ import annotations

import asyncio
import json
import subprocess
import sys
from pathlib import Path

import edge_tts

ROOT = Path(__file__).resolve().parents[1]
I18N = ROOT / "frontend" / "src" / "i18n.js"
AUDIO_DIR = ROOT / "frontend" / "public" / "audio"
VOICE = "ar-EG-ShakirNeural"
RATE = "-5%"

ARABIC_DIGITS = str.maketrans("٠١٢٣٤٥٦٧٨٩", "0123456789")
SPEECH_REPLACEMENTS = {
    "JPG": "جيه بي جي",
    "PNG": "بي إن جي",
    "WEBP": "ويب بي",
    "HTTPS": "إتش تي تي بي إس",
    "VoiceCash": "فويس كاش",
}
DENOMINATIONS = {
    "1": "جنيه واحد",
    "5": "خمسة جنيه",
    "10": "عشرة جنيه",
    "20": "عشرين جنيه",
    "50": "خمسين جنيه",
    "100": "مية جنيه",
    "200": "ميتين جنيه",
}
DISCLAIMER = "ممكن يغلط، والنتيجة مش فحص لأصالة العملة."


def speech_text(text: str) -> str:
    normalized = text.translate(ARABIC_DIGITS)
    for acronym, spoken in SPEECH_REPLACEMENTS.items():
        normalized = normalized.replace(acronym, spoken)
    return normalized.strip()


def load_arabic_copy() -> dict:
    script = (
        f"import({json.dumps(I18N.as_uri())})"
        ".then(m => process.stdout.write(JSON.stringify(m.translations.ar)))"
    )
    result = subprocess.run(
        ["node", "--input-type=module", "-e", script],
        check=True,
        capture_output=True,
        text=True,
        encoding="utf-8",
    )
    return json.loads(result.stdout)


def build_manifest() -> dict[str, str]:
    copy = load_arabic_copy()
    manifest: dict[str, str] = {}
    for group in ("speech", "errors"):
        for key, value in copy[group].items():
            if not isinstance(value, str):
                continue
            if group == "speech" and key == "noVoiceEn":
                continue
            manifest[f"ar-{group}-{key}.mp3"] = speech_text(value)

    for amount, phrase in DENOMINATIONS.items():
        manifest[f"ar-denom-{amount}.mp3"] = f"النموذج رجّح {phrase}."

    for percent in range(75, 101):
        manifest[f"ar-conf-{percent}.mp3"] = f"ثقة النموذج {percent} بالمئة."

    manifest["ar-disclaimer.mp3"] = DISCLAIMER
    return manifest


async def synthesize(text: str, target: Path) -> None:
    last_error: Exception | None = None
    for attempt in range(4):
        try:
            await edge_tts.Communicate(text, VOICE, rate=RATE).save(str(target))
            return
        except Exception as exc:  # transient edge-tts websocket errors
            last_error = exc
            await asyncio.sleep(0.6 * (attempt + 1))
    raise RuntimeError(f"Failed to synthesize {target.name}: {last_error}")


async def main() -> int:
    if not I18N.is_file():
        raise FileNotFoundError(f"Translation file was not found: {I18N}")

    AUDIO_DIR.mkdir(parents=True, exist_ok=True)
    manifest = build_manifest()
    for filename, text in manifest.items():
        target = AUDIO_DIR / filename
        await synthesize(text, target)
        print(f"{filename}: {target.stat().st_size} bytes")

    for stale in AUDIO_DIR.glob("denomination-*.wav"):
        stale.unlink()
        print(f"removed stale {stale.name}")

    print(f"Generated {len(manifest)} Egyptian male voice assets with {VOICE}.")
    return 0


if __name__ == "__main__":
    sys.exit(asyncio.run(main()))
