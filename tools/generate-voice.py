#!/usr/bin/env python3
"""Regenerate Scheme Saathi's pre-recorded Telugu voice files.

Voice: Piper `te_IN-maya-medium` (GitHub: rhasspy/piper / OHF-Voice/piper1-gpl,
voice model CC-BY-4.0, free, offline, no API key, no card).
Install once:  pip install piper-tts
                python -m piper.download_voices te_IN-maya-medium
Run:            python3 tools/generate-voice.py
Output:         app/audio/*.mp3 + app/voice-map.js (exact-text -> audio file)

The keys in voice-map.js are built EXACTLY like app.js builds its spoken
strings, so speak() finds the MP3 for every fixed phrase. Dynamic text
(grievance read-back of the user's own words, Talliki counts above 5,
grievance numbers) has no MP3 and falls back to the browser voice.
"""
import json
import os
import re
import shutil
import subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
AUDIO = ROOT / "app" / "audio"
MODEL = "te_IN-maya-medium"
# piper binary + voice model: use env overrides, else PATH / repo-local file.
PIPER = os.environ.get("PIPER_BIN") or shutil.which("piper") or "piper"
MODEL_PATH = os.environ.get("PIPER_MODEL") or str(ROOT / "tools" / f"{MODEL}.onnx")

DOCS = {
    "talliki": ["ఆధార్ కార్డు", "పాఠశాల ప్రవేశ ధ్రువీకరణ పత్రం", "బ్యాంకు ఖాతా వివరాలు"],
    "annadata": ["ఆధార్ కార్డు", "భూమి పత్రాలు (పట్టాదారు పాస్‌బుక్)", "బ్యాంకు ఖాతా వివరాలు"],
    "ntr": ["ఆధార్ కార్డు", "వయసు ధ్రువీకరణ పత్రం", "బ్యాంకు ఖాతా వివరాలు"],
    "deepam": ["ఆధార్ కార్డు", "వంటగ్యాస్ అనుసంధానం వివరాలు", "బ్యాంకు ఖాతా వివరాలు"],
    "stree": ["ఆధార్ కార్డు"],
}
APPLY = {
    "talliki": "దరఖాస్తు చేయడానికి మీ దగ్గరలోని మీసేవా కేంద్రానికి వెళ్లండి లేదా ఆంధ్రప్రదేశ్ ప్రభుత్వ అధికారిక వెబ్‌సైట్‌లో చూడండి.",
    "annadata": "దరఖాస్తు చేయడానికి మీ దగ్గరలోని మీసేవా కేంద్రానికి వెళ్లండి లేదా ఆంధ్రప్రదేశ్ ప్రభుత్వ అధికారిక వెబ్‌సైట్‌లో చూడండి.",
    "ntr": "దరఖాస్తు చేయడానికి మీ దగ్గరలోని మీసేవా కేంద్రానికి వెళ్లండి లేదా ఆంధ్రప్రదేశ్ ప్రభుత్వ అధికారిక వెబ్‌సైట్‌లో చూడండి.",
    "deepam": "దరఖాస్తు చేయడానికి మీ వంటగ్యాస్ పంపిణీ కేంద్రాన్ని సంప్రదించండి లేదా ఆంధ్రప్రదేశ్ ప్రభుత్వ అధికారిక వెబ్‌సైట్‌లో చూడండి.",
    "stree": "బస్సులో ఆధార్ కార్డు చూపిస్తే చాలు — ఉచితంగా ప్రయాణించవచ్చు.",
}
NAME_TE = {
    "talliki": "తల్లికి వందనం",
    "annadata": "అన్నదాత సుఖీభవ",
    "ntr": "ఎన్‌టీఆర్ భరోసా పింఛను",
    "deepam": "దీపం 2.0",
    "stree": "స్త్రీ శక్తి",
}
AMOUNT_TE = {
    "annadata": "సంవత్సరానికి ₹20,000 (₹14,000 రాష్ట్రం + ₹6,000 పీఎం-కిసాన్)",
    "ntr": "నెలకు ₹4,000; వికలాంగులకు ₹6,000; పూర్తి వికలాంగులకు ₹10,000",
    "deepam": "సంవత్సరానికి 3 ఉచిత గ్యాస్ సిలిండర్లు",
    "stree": "మహిళలకు ఉచిత బస్సు ప్రయాణం",
}


def finish(scheme, eligible, count=None):
    """Mirror app.js finishFlow() exactly."""
    name = NAME_TE[scheme]
    if eligible:
        if scheme == "talliki":
            total = count * 15000
            text = f"మీకు {name} వస్తుంది. {count} మంది పిల్లలకు మొత్తం ₹{total:,} వస్తుంది. "
        else:
            text = f"మీకు {name} వస్తుంది. {AMOUNT_TE[scheme]}. "
    else:
        text = f"మీకు ప్రస్తుతం {name} రావడం లేదు. కారణం: అర్హత నిబంధనలన్నీ సరిపోలలేదు. "
    text += "పత్రాలు: " + ", ".join(DOCS[scheme]) + ". " + APPLY[scheme]
    return text


def audio_friendly(text):
    """₹30,000 -> 30,000 రూపాయలు (natural Telugu word order for speech)."""
    return re.sub(r"₹([\d,]+)", r"\1 రూపాయలు", text)


PHRASES = [
    # questions (askTe + hint), exactly as app.js builds them
    ("q-talliki-children", "మీ పిల్లలు బడికి వెళ్తున్నారా? (అవును లేదా కాదు అని చెప్పండి)"),
    ("q-talliki-count", "ఎంత మంది పిల్లలు బడికి వెళ్తున్నారు? (సంఖ్య చెప్పండి — ఒకటి, రెండు, మూడు…)"),
    ("q-annadata-farmer", "మీరు రైతువా? (అవును లేదా కాదు అని చెప్పండి)"),
    ("q-annadata-land", "మీ పేరు మీద వ్యవసాయ భూమి ఉందా? (అవును లేదా కాదు అని చెప్పండి)"),
    ("q-ntr-age", "మీ వయసు 60 సంవత్సరాలు పైగా ఉందా? (అవును లేదా కాదు అని చెప్పండి)"),
    ("q-deepam-lpg", "మీ పేరు మీద వంటగ్యాస్ అనుసంధానం ఉందా? (అవును లేదా కాదు అని చెప్పండి)"),
    # retries / errors
    ("retry-count", "సంఖ్య చెప్పండి — ఒకటి, రెండు, మూడు… లేదా అవును / కాదు అని చెప్పండి."),
    ("retry-yesno", "అర్థం కాలేదు. అవును లేదా కాదు అని చెప్పండి."),
    ("retry-mic", "మైక్రోఫోన్ పనిచేయడం లేదు. మళ్లీ ప్రయత్నించండి."),
    # unknown scheme help
    ("help-unknown", "ఆ పథకం గురించి నాకు సమాచారం లేదు. తల్లికి వందనం, అన్నదాత సుఖీభవ, ఎన్‌టీఆర్ భరోసా, దీపం 2.0, స్త్రీ శక్తి — వీటిలో ఏదైనా అడగండి."),
    # not-launched warnings
    ("warn-aadabidda", "ఆడబిడ్డ నిధి పథకం ఇంకా ప్రారంభం కాలేదు. ఎవరైనా డబ్బులు ఇస్తామని చెబితే, అది మోసం — నమ్మకండి."),
    ("warn-unemployment", "₹3,000 నెలవారీ నిరుద్యోగ భృతి పథకం ఇంకా ప్రారంభం కాలేదు. ఎవరైనా డబ్బులు ఇస్తామని చెబితే, అది మోసం — నమ్మకండి."),
    # grievance prompts
    ("grv-ask", "మీ ఫిర్యాదు చెప్పండి. మైక్రోఫోన్ బటన్‌ను నొక్కి మాట్లాడండి లేదా కింద రాయండి."),
    ("grv-empty", "ఫిర్యాదు చెప్పలేదు. మళ్లీ చెప్పండి లేదా రాయండి."),
    ("grv-again", "సరే, మళ్లీ చెప్పండి. మైక్రోఫోన్ బటన్‌ను నొక్కి ఫిర్యాదు చెప్పండి."),
    ("grv-type-first", "ముందుగా ఫిర్యాదు రాయండి లేదా మైక్రోఫోన్‌లో చెప్పండి."),
]
# finish-flow answers (built like app.js finishFlow)
for n in (1, 2, 3, 4, 5):
    PHRASES.append((f"fin-talliki-{n}", finish("talliki", True, n)))
PHRASES.append(("fin-talliki-no", finish("talliki", False)))
for s in ("annadata", "ntr", "deepam"):
    PHRASES.append((f"fin-{s}-yes", finish(s, True)))
    PHRASES.append((f"fin-{s}-no", finish(s, False)))
PHRASES.append(("fin-stree-yes", finish("stree", True)))


def main():
    AUDIO.mkdir(parents=True, exist_ok=True)
    voice_map = {}
    for slug, key in PHRASES:
        wav = AUDIO / f"{slug}.wav"
        mp3 = AUDIO / f"{slug}.mp3"
        spoken = audio_friendly(key)
        subprocess.run(
            [PIPER, "--model", MODEL_PATH, "--output-file", str(wav), spoken],
            check=True, capture_output=True,
        )
        subprocess.run(
            ["ffmpeg", "-y", "-v", "error", "-i", str(wav),
             "-codec:a", "libmp3lame", "-q:a", "4", str(mp3)],
            check=True,
        )
        wav.unlink()
        voice_map[key] = f"audio/{slug}.mp3"
        print(f"{slug}: {mp3.stat().st_size} bytes")
    out = ROOT / "app" / "voice-map.js"
    out.write_text(
        "// Pre-recorded Telugu voice (Piper te_IN-maya-medium). Auto-generated by tools/generate-voice.py — do not edit by hand.\n"
        + "const VOICE_FILES = "
        + json.dumps(voice_map, ensure_ascii=False, indent=1)
        + ";\n",
        encoding="utf-8",
    )
    print(f"wrote {out} with {len(voice_map)} entries")


if __name__ == "__main__":
    main()
