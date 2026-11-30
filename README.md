# Scheme Saathi — Telugu voice assistant for AP government schemes

Scaler x Wispr Flow Hackathon, Round 2 — Civic Services track. Built solo from the Round 1 idea into a working prototype.

## What it does

Ask about an Andhra Pradesh government scheme in Telugu or English — by speaking: dictate with Wispr Flow into the input box (typing works too, as a fallback when dictation is unavailable). The app checks eligibility with 2–3 short questions, then speaks the result: eligible or not, the amount, the documents to carry, and where to apply. For schemes that have not launched (Aadabidda Nidhi, ₹3,000/month unemployment allowance) it warns plainly that they are not live and that anyone promising that money is a fraud. Complaints can be filed too: dictate or type the grievance, hear it read back, confirm, and get a tracking number.

## How to run (no secret keys needed)

```bash
docker compose up
```

Open http://localhost:8082 in Chrome. Without Docker: serve the `app/` folder with any static server, e.g. `python3 -m http.server 8080 --directory app`.

## Limitations (honest)

- The main task is done by speaking: dictate with Wispr Flow (system-wide dictation) into the input box. Typing in the box is the fallback. There is no built-in mic listening — the app itself does not capture audio; the app still speaks every answer out loud.
- Spoken answers are pre-recorded Piper audio for fixed sentences (Telugu `te_IN-maya-medium`, English `en_US-lessac-medium`); dynamic sentences use the browser voice.
- Scheme facts were verified from official AP sources in Nov 2026; amounts and rules can change — always check the official AP portal.
- Grievances are stored in the browser (localStorage) only. This is a prototype, not a government system.
- Static site only — no backend, no database, no account, no API key.

## స్వరం — ఉచితంగా సహజమైన తెలుగు

మాట్లాడే సమాధానాల కోసం **పైపర్ `te_IN-maya-medium`** ముందే తయారుచేసిన ధ్వనిని ఉపయోగిస్తాం
(గిట్‌హబ్: rhasspy/piper; స్వర నమూనా అనుమతి CC-BY-4.0 — ఉచితం, అంతర్జాలం లేకుండానూ పనిచేస్తుంది; రహస్య సంకేతం లేదా చెల్లింపు వివరాలు అవసరం లేదు). స్థిర వాక్యాలన్నీ (ప్రశ్నలు, మళ్లీ అడిగే మాటలు, హెచ్చరికలు, చివరి సమాధానాలు) `app/audio/` లోని ఎం‌పీ3 ధ్వనులుగా ఉంటాయి. ఖచ్చితమైన వాక్యానికి ధ్వని ఉంటే `app.js` దాన్ని వినిపిస్తుంది; లేకపోతే విహారిణిలోని తెలుగు స్వరాన్ని ఉపయోగిస్తుంది. ఫిర్యాదు చదివి వినిపించడం, ఐదుకంటే ఎక్కువ పిల్లల లెక్క వంటి మారే వాక్యాలు ఎల్లప్పుడూ విహారిణి స్వరంతో వినిపిస్తాయి.

అన్ని ధ్వనులను మళ్లీ తయారుచేయడానికి ఒక ఆజ్ఞ: ముందుగా `pip install piper-tts`, తరువాత స్వర నమూనాను పొందండి: `python -m piper.download_voices te_IN-maya-medium`.

```bash
python3 tools/generate-voice.py
```

## Updates — 30 Nov 2026

- **English is now the default language** (Telugu still available from the toggle; the choice is saved).
- **Wispr Flow dictation:** Wispr Flow has no public web API a page can call — its official API is closed to new developers — so the app uses it the honest way: Wispr Flow is a system-wide dictation app that types what you speak into the focused text box. Open Wispr Flow, press its dictation hotkey, speak, and the words land in the box; press Ask and the app answers.
- **Correct answers:** a "no" to a required eligibility question now ends the check at once (earlier the app kept asking, and a later answer could flip "not eligible" into "eligible"). Answering the children question with a number ("two children") now counts as yes + that number.
- **Input is the text box only:** the built-in mic listening is removed — no mic button, no auto-listen. The app still speaks every answer out loud. You type the question, or dictate it with Wispr Flow into the box.
- **Language follows your input:** typing or dictating in Telugu script while the app is in English switches the app to Telugu automatically, so the questions and answers come back in Telugu too. English input stays in English. (Wispr Flow itself must be set to the language you speak — see Settings → General → My languages in Wispr Flow; Telugu cannot be auto-detected by Wispr, so select it explicitly when you dictate in Telugu.)

## ప్రధాన విధానం

1. వినియోగదారు తెలుగులో లేదా ఇంగ్లీషులో ప్రశ్నను రాస్తారు, లేదా విస్పర్ ఫ్లోతో చెప్పి పెట్టెలోకి దింపుతారు.
2. అనువర్తనం పథకాన్ని గుర్తించి, అర్హత గురించి 2–3 ప్రశ్నలను స్వరంతో అడుగుతుంది; వినియోగదారు ప్రతి సమాధానాన్ని రాస్తారు లేదా విస్పర్ ఫ్లోతో చెబుతారు.
3. అర్హత ఉందా లేదా, కారణం, అవసరమైన పత్రాలు, దరఖాస్తు విధానం — అన్నింటినీ సరళమైన తెలుగులో చెబుతుంది.
4. ఇంకా ప్రారంభం కాని పథకాల గురించి (ఆడబిడ్డ నిధి, ₹3,000 నెలవారీ నిరుద్యోగ భృతి) డబ్బులు వస్తాయని హామీ ఇవ్వకుండా, మోసంపై స్పష్టమైన హెచ్చరిక ఇస్తుంది.

## ఫైళ్లు

- `docker-compose.yml` — ఒక సేవ; ఎన్‌జిన్క్స్ ద్వారా `app/` ను 8082 పోర్టులో అందిస్తుంది.
- `app/index.html` — తెలుగు/ఇంగ్లీషు తెర: ప్రశ్న పెట్టె, సమాధానం, పథకాల జాబితా, ఫిర్యాదుల విభాగం.
- `app/schemes.js` — ధృవీకరించిన పథక వివరాలు, అర్హత ప్రశ్నలు, మాటల ఆధారంగా పథకం గుర్తింపు.
- `app/app.js` — ప్రశ్న పెట్టె విధానం, భాష స్వయంచాలకంగా మారడం (తెలుగు రాస్తే తెలుగు), స్వర వినిపింపు (పైపర్ + విహారిణి స్వరం), తల్లికి వందనం మరియు అన్నదాత సుఖీభవ ప్రదర్శనలు, సంఖ్యల సమాధానాలు ("రెండు" పిల్లలు → ₹30,000).
- `app/grievance.js` — విహారిణి స్థానిక నిల్వలో ఫిర్యాదు నమోదు, చదివి వినిపించడం, నిర్ధారణ, భద్రపరచడం, జాబితా, తొలగింపు.

## పూర్తయినవి (2026 నవంబరు 28)

1. స్వరంతో ఫిర్యాదు నమోదు: ఫిర్యాదును చెప్పండి; అనువర్తనం తిరిగి చదువుతుంది; అవును/కాదు అని నిర్ధారించాక స్థానిక నిల్వలో గుర్తింపు సంఖ్యతో భద్రపరుస్తుంది. స్థితి పెండింగ్‌లో ఉంటుంది; జాబితా నుంచి తొలగించవచ్చు.
2. అన్నదాత సుఖీభవ పథకానికి పూర్తి స్వర విధానం: రైతునా, భూమి మీ పేరుమీద ఉందా అనే అర్హత ప్రశ్నలు; తల్లికి వందనం విధానంతో పాటు మైక్రోఫోన్ లేని ప్రదర్శన.
3. మెరుగులు: ప్రశ్న పెట్టె మాత్రమే (మైక్ వినడం తీసేశాం), భాష స్వయంచాలకంగా మారడం, తెలుగు తెర పదాలు, తెలుగు దోష సందేశాలు.

## సమర్పణ తనిఖీ జాబితా

- [ ] రహస్య సంకేతాలు లేకుండా పనిచేసే, బహిరంగ గిట్‌హబ్ భాండాగారం; ఇందులో README మరియు `docker-compose.yml` ఉండాలి.
- [ ] భాండాగారంలో మీ స్వంత కోడ్ 300 పంక్తులకు మించి ఉండాలి.
- [ ] యూట్యూబ్ లేదా లూమ్‌లో గరిష్ఠంగా 3 నిమిషాల ప్రత్యక్ష ప్రదర్శన వీడియో.
- [ ] గరిష్ఠంగా 30 పేజీలు లేదా 10 ఎం‌బీ పరిమాణంలో ప్రదర్శన పత్రం.
- [ ] 2026 నవంబరు 30 సోమవారం, భారత కాలమానం రాత్రి 11:59 లోపు ఒక్కసారి మాత్రమే సమర్పించండి. డిసెంబరు 2 వరకు అన్నీ బహిరంగంగా, పనిచేసేలా ఉంచండి.

## మీ కంప్యూటరులో ఇంకా చేయాల్సినవి

- `docker compose up` ప్రారంభించి, http://localhost:8082 తెరవండి. ప్రశ్న పెట్టెలో రాసి లేదా విస్పర్ ఫ్లోతో చెప్పి తెలుగు విధానాన్ని రెండుసార్లు పరీక్షించండి (తల్లికి వందనం, అన్నదాత సుఖీభవ, ఫిర్యాదు).
- ప్రత్యక్ష స్వర సంభాషణతో అనువర్తనం పనిచేస్తున్నట్లు చూపించే, గరిష్ఠంగా 3 నిమిషాల ప్రదర్శన వీడియోను నమోదు చేయండి.
