# Jan Awaaz — Voice-First Civic Complaint Filing

A working prototype for the Scaler × Wispr Flow "India Runs on Voice" hackathon (Round 2).

## What it does
Residents report a civic issue by speaking instead of filling a form. The app captures the complaint and location by voice, reads everything back, asks for consent, then issues a reference number. Status can be checked later by speaking or typing the reference number.

## Voice-first flow
1. Choose language (Hindi / English)
2. Choose issue type
3. Speak the complaint
4. Speak the area / ward
5. Review (text-to-speech read-back) + consent
6. Submit → reference number
7. Status check

## Run with Docker
```bash
docker compose up --build
```
Open http://localhost:8080

## Run without Docker
Open `index.html` in Chrome or Edge (Web Speech API required).

## No secret keys
The app uses the browser's built-in SpeechRecognition and SpeechSynthesis. No API keys are required.

## Files
- `index.html` — UI
- `styles.css` — styling
- `app.js` — voice flow, storage, status check
- `docker-compose.yml` / `Dockerfile` — one-command start