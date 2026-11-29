#!/usr/bin/env python3
"""Regenerate Scheme Saathi's pre-recorded voice files (Telugu + English).

Telugu voice: Piper `te_IN-maya-medium`. English voice: Piper
`en_US-lessac-medium`. Both from GitHub: rhasspy/piper / OHF-Voice/piper1-gpl,
voice models CC-BY-4.0, free, offline, no API key, no card.
Install once:  pip install piper-tts
                python -m piper.download_voices te_IN-maya-medium
                python -m piper.download_voices en_US-lessac-medium
Run:            python3 tools/generate-voice.py [--te-only | --en-only]
Output:         app/audio/*.mp3 (Telugu) + app/audio/en/*.mp3 (English)
                + app/voice-map.js (exact-text -> audio file, per language)

The keys in voice-map.js are built EXACTLY like app.js builds its spoken
strings, so speak() finds the MP3 for every fixed phrase. Dynamic text
(grievance read-back of the user's own words, Talliki counts above 5,
grievance numbers) has no MP3 and falls back to the browser voice.
"""
import argparse
import json
import os
import re
import shutil
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
AUDIO = ROOT / "app" / "audio"
AUDIO_EN = AUDIO / "en"
MODEL_TE = "te_IN-maya-medium"
MODEL_EN = "en_US-lessac-medium"
# piper binary + voice models: use env overrides, else PATH / repo-local file.
PIPER = os.environ.get("PIPER_BIN") or shutil.which("piper") or "piper"
MODEL_TE_PATH = os.environ.get("PIPER_MODEL") or str(ROOT / "tools" / f"{MODEL_TE}.onnx")
MODEL_EN_PATH = os.environ.get("PIPER_MODEL_EN") or str(ROOT / "tools" / f"{MODEL_EN}.onnx")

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

# English mirrors of the same facts (same amounts, same documents, same meaning).
DOCS_EN = {
    "talliki": ["Aadhaar card", "School admission proof", "Bank account details"],
    "annadata": ["Aadhaar card", "Land records (Pattadar passbook)", "Bank account details"],
    "ntr": ["Aadhaar card", "Age proof", "Bank account details"],
    "deepam": ["Aadhaar card", "LPG connection details", "Bank account details"],
    "stree": ["Aadhaar card"],
}
APPLY_EN = {
    "talliki": "To apply, visit your nearest MeeSeva centre or check the official Andhra Pradesh government website.",
    "annadata": "To apply, visit your nearest MeeSeva centre or check the official Andhra Pradesh government website.",
    "ntr": "To apply, visit your nearest MeeSeva centre or check the official Andhra Pradesh government website.",
    "deepam": "To apply, contact your LPG distribution centre or check the official Andhra Pradesh government website.",
    "stree": "Just show your Aadhaar card in the bus — you can travel free.",
}
NAME_EN = {
    "talliki": "Talliki Vandanam",
    "annadata": "Annadata Sukhibhava",
    "ntr": "NTR Bharosa pension",
    "deepam": "Deepam 2.0",
    "stree": "Stree Shakti",
}
AMOUNT_EN = {
    "annadata": "₹20,000 per year (₹14,000 from the state + ₹6,000 PM-Kisan)",
    "ntr": "₹4,000 per month; ₹6,000 for disabled persons; ₹10,000 for fully disabled persons",
    "deepam": "3 free gas cylinders per year",
    "stree": "Free bus travel for women",
}


def finish(scheme, eligible, count=None):
    """Mirror app.js finishFlow() exactly (Telugu)."""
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


def finish_en(scheme, eligible, count=None):
    """Mirror app.js finishFlow() exactly (English)."""
    name = NAME_EN[scheme]
    if eligible:
        if scheme == "talliki":
            total = count * 15000
            child_word = "child" if count == 1 else "children"
            text = f"You are eligible for {name}. For {count} {child_word}, the total amount is ₹{total:,}. "
        else:
            text = f"You are eligible for {name}. {AMOUNT_EN[scheme]}. "
    else:
        text = f"You are currently not eligible for {name}. Reason: not all eligibility conditions are met. "
    text += "Documents: " + ", ".join(DOCS_EN[scheme]) + ". " + APPLY_EN[scheme]
    return text


def audio_friendly(text):
    """₹30,000 -> 30,000 రూపాయలు (natural Telugu word order for speech)."""
    return re.sub(r"₹([\d,]+)", r"\1 రూపాయలు", text)


def audio_friendly_en(text):
    """₹30,000 -> 30,000 rupees (so the English voice reads the amount)."""
    return re.sub(r"₹([\d,]+)", r"\1 rupees", text)


PHRASES = [
    # greeting on page load (spoken + shown), exactly as app.js builds it
    ("greeting", "నమస్తే! మీకు ఏ పథకం గురించి తెలుసుకోవాలి? చెప్పండి."),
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

PHRASES_EN = [
    # greeting on page load (spoken + shown), exactly as app.js builds it
    ("greeting", "Hello! Which scheme would you like to know about? Please tell me."),
    # questions (askEn + hint), exactly as app.js builds them
    ("q-talliki-children", "Do your children go to school? (Say yes or no)"),
    ("q-talliki-count", "How many children go to school? (Say a number — one, two, three…)"),
    ("q-annadata-farmer", "Are you a farmer? (Say yes or no)"),
    ("q-annadata-land", "Is the farmland in your name? (Say yes or no)"),
    ("q-ntr-age", "Are you above 60 years of age? (Say yes or no)"),
    ("q-deepam-lpg", "Is there an LPG gas connection in your name? (Say yes or no)"),
    # retries / errors
    ("retry-count", "Say a number — one, two, three… or say yes / no."),
    ("retry-yesno", "I did not understand. Say yes or no."),
    ("retry-mic", "The microphone is not working. Please try again."),
    # unknown scheme help
    ("help-unknown", "I do not have information about that scheme. Ask about Talliki Vandanam, Annadata Sukhibhava, NTR Bharosa, Deepam 2.0, Stree Shakti — any of these."),
    # not-launched warnings
    ("warn-aadabidda", "The Aadabidda Nidhi scheme has not launched yet. If anyone says they will give you money, it is a fraud — do not believe them."),
    ("warn-unemployment", "The ₹3,000 monthly unemployment allowance scheme has not launched yet. If anyone says they will give you money, it is a fraud — do not believe them."),
    # grievance prompts
    ("grv-ask", "Please tell me your complaint. Press the microphone button and speak, or type it below."),
    ("grv-empty", "You did not say the complaint. Please say it again or type it."),
    ("grv-again", "Okay, please say it again. Press the microphone button and tell me your complaint."),
    ("grv-type-first", "First write the complaint or speak it into the microphone."),
]
# finish-flow answers (built like app.js finishFlow, English branch)
for n in (1, 2, 3, 4, 5):
    PHRASES_EN.append((f"fin-talliki-{n}", finish_en("talliki", True, n)))
PHRASES_EN.append(("fin-talliki-no", finish_en("talliki", False)))
for s in ("annadata", "ntr", "deepam"):
    PHRASES_EN.append((f"fin-{s}-yes", finish_en(s, True)))
    PHRASES_EN.append((f"fin-{s}-no", finish_en(s, False)))
PHRASES_EN.append(("fin-stree-yes", finish_en("stree", True)))


def generate(phrases, out_dir, model_path, friendly, label):
    out_dir.mkdir(parents=True, exist_ok=True)
    voice_map = {}
    for slug, key in phrases:
        wav = out_dir / f"{slug}.wav"
        mp3 = out_dir / f"{slug}.mp3"
        spoken = friendly(key)
        subprocess.run(
            [PIPER, "--model", model_path, "--output-file", str(wav), spoken],
            check=True, capture_output=True,
        )
        subprocess.run(
            ["ffmpeg", "-y", "-v", "error", "-i", str(wav),
             "-codec:a", "libmp3lame", "-q:a", "4", str(mp3)],
            check=True,
        )
        wav.unlink()
        voice_map[key] = f"audio/{'en/' if label == 'en' else ''}{slug}.mp3"
        print(f"{label}/{slug}: {mp3.stat().st_size} bytes")
    return voice_map


def main():
    parser = argparse.ArgumentParser(description="Regenerate Scheme Saathi voice files.")
    group = parser.add_mutually_exclusive_group()
    group.add_argument("--te-only", action="store_true", help="Regenerate Telugu files only")
    group.add_argument("--en-only", action="store_true", help="Regenerate English files only")
    args = parser.parse_args()

    do_te = not args.en_only
    do_en = not args.te_only
    if do_te and not Path(MODEL_TE_PATH).exists():
        print(f"Telugu model not found: {MODEL_TE_PATH}", file=sys.stderr)
        print("Download it: python -m piper.download_voices te_IN-maya-medium", file=sys.stderr)
        sys.exit(1)
    if do_en and not Path(MODEL_EN_PATH).exists():
        print(f"English model not found: {MODEL_EN_PATH}", file=sys.stderr)
        print("Download it: python -m piper.download_voices en_US-lessac-medium", file=sys.stderr)
        sys.exit(1)

    # When regenerating one language only, keep the other language's map
    # from the existing voice-map.js instead of rebuilding it.
    existing = {"te": {}, "en": {}}
    out = ROOT / "app" / "voice-map.js"
    if out.exists():
        try:
            raw = out.read_text(encoding="utf-8")
            start = raw.index("{")
            existing = json.loads(raw[start:raw.rindex("}") + 1])
            if "te" not in existing:  # old flat format — treat whole map as Telugu
                existing = {"te": existing, "en": {}}
        except (ValueError, json.JSONDecodeError):
            existing = {"te": {}, "en": {}}

    voice_map_te = existing.get("te", {})
    voice_map_en = existing.get("en", {})
    if do_te:
        voice_map_te = generate(PHRASES, AUDIO, MODEL_TE_PATH, audio_friendly, "te")
    if do_en:
        voice_map_en = generate(PHRASES_EN, AUDIO_EN, MODEL_EN_PATH, audio_friendly_en, "en")

    out.write_text(
        "// Pre-recorded voice (Piper): Telugu te_IN-maya-medium + English en_US-lessac-medium.\n"
        "// Auto-generated by tools/generate-voice.py — do not edit by hand.\n"
        + "const VOICE_FILES = "
        + json.dumps({"te": voice_map_te, "en": voice_map_en}, ensure_ascii=False, indent=1)
        + ";\n",
        encoding="utf-8",
    )
    print(f"wrote {out} with {len(voice_map_te)} Telugu + {len(voice_map_en)} English entries")


if __name__ == "__main__":
    main()
