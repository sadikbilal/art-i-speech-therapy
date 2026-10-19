# ART-İ: Speech Therapy Assistant for Children

Mobile pronunciation practice app for Turkish-speaking children aged 2–6 with articulation disorders. The child says a target word, and a speech API scores each sound as correct, ambiguous or incorrect.

**Awards:** 1st place at ÜNİFEST 2026 (₺75,000, May 2026) · TEKNOFEST 2025 Assistive Living Technologies finalist (14th) · Konya Teknokent Boost the Idea 1st · Girişim Express 2025 3rd

> ART-İ gives exercise feedback. It is not a diagnostic tool and does not replace a speech-language pathologist.

> This is a curated public subset of a private team repository. Clinical documents, pilot data, sample recordings and backend security rules are not included.

## How it works

```mermaid
flowchart LR
    A[Child records word<br/>Expo app, expo-audio] -->|multipart: audio + target_text| B[FastAPI /v1/analyze]
    B --> C[ffmpeg → 16 kHz mono WAV]
    C --> D[WebRTC VAD<br/>speech segments]
    D --> E[wav2vec2 CTC<br/>forced alignment]
    E --> F[GOP scoring<br/>per phoneme]
    F -->|correct / ambiguous / incorrect / uncertain| G[Result screen<br/>+ mouth animation]
    G --> H[(Firestore<br/>progress, child profiles)]
    H --> I[Parent progress view<br/>Therapist dashboard]
```

1. **Recording:** the Expo app records the child and uploads the audio with the target word, for example `araba`.
2. **Normalisation and VAD:** ffmpeg converts the audio to 16 kHz mono, then WebRTC VAD finds the speech region.
3. **Alignment:** `jonatasgrosman/wav2vec2-large-xlsr-53-turkish` aligns each character of the target word to a time span using CTC.
4. **Scoring:** a Goodness-of-Pronunciation score is computed for each aligned unit:
   `mean log P(target) − mean max log P(other)`, passed through a sigmoid.
   Configurable thresholds then map the score to `correct`, `ambiguous` or `incorrect`. Low model confidence becomes `uncertain`.
5. **Feedback:** the app shows a result per sound and plays a short mouth-articulation loop for the target phoneme. The loops are exported from Blender as MP4; the integration code is in `phonemeAssets.ts`, and the animation files themselves are not in this repository.
6. **Tracking:** results go to Firestore. Parents see progress per letter, and linked therapists see their children on a dashboard.

The API also runs in a stub mode (`ALIGNER=stub`, `SCORER=stub`) with no model download, which is useful for UI development.

## Features

- Guided exercises per letter or phoneme, with progression and celebration feedback
- Story mode: chapters sequenced by phoneme difficulty, with cutscenes, stickers, an XP bar, streaks and daily challenges
- Parent flow: child profiles, KVKK parental-consent screen, progress charts
- Therapist role: dashboard with role-based routing
- ML tooling: a two-stage wav2vec2 fine-tuning pipeline (CTC head, then a pronunciation classifier head), telephony-style audio augmentation, and phoneme difficulty grading based on Turkish acquisition norms
- An HTML/JS labelling tool for speech-language pathologists to annotate recordings

## Tech stack

| Layer | Tools |
|---|---|
| Mobile | React Native 0.81 (Expo SDK 54), TypeScript, Zustand, Firebase Auth + Firestore, expo-audio, Lottie |
| Speech API | Python, FastAPI, WebRTC VAD, ffmpeg, PyTorch / torchaudio, Hugging Face Transformers |
| Model | wav2vec2 XLSR-53 Turkish (CTC alignment + GOP scoring) |
| ML | wav2vec2 fine-tuning scripts, audio augmentation |
| Infra | Docker, Docker Compose |
| 3D | Blender (mouth articulation animations) |

## Repository structure

```
apps/mobile/          Expo app: screens, navigation, stores, Firebase services, speech API client
services/speech-api/  FastAPI service: VAD, CTC alignment, GOP scorer, stubs, tests
ml/                   Fine-tuning pipeline (CTC + classifier), augmentation, phoneme grades
scripts/              Phoneme difficulty grading, adb helper
tools/slp-labeler/    Browser-based labelling tool for SLPs
tests/                Augmentation tests
```

## Running locally

```bash
# Speech API, stub mode (no model download)
docker build -t art-i-speech-api services/speech-api
docker run --rm -p 8000:8000 art-i-speech-api

# Speech API with the real wav2vec2 model (~1.2 GB, needs HF_TOKEN)
make build-api && make run-api

# Mobile app
cd apps/mobile
cp .env.example .env   # set EXPO_PUBLIC_SPEECH_API_URL and your own Firebase project
npm install
npx expo start
```

To test from a physical Android device over USB, run `./scripts/adb-reverse-api.sh` and use `http://127.0.0.1:8000`.

Speech API tests:

```bash
cd services/speech-api && pytest tests/ -m "not slow"
```

## Next version

A rewrite (ART-İ v2) is in progress. It moves to phoneme-level CTC fine-tuning with a G2P front end, ONNX export of the model, and a FastAPI + PostgreSQL backend in place of Firebase.

## My role

I built this codebase: the Expo app (screens, navigation, state, Firebase integration), the speech API (VAD, CTC alignment, GOP scoring), the ML training and augmentation scripts, and the SLP labelling tool. I presented the project to the ÜNİFEST 2026 jury.

## Credits

Built by the "Sona" team within AYZEK (Selçuk University Algorithm & AI Society). Academic advisor: Dr. Sema Servi.
