import os
import traceback
from io import BytesIO
from pathlib import Path
from typing import Dict, Tuple

import soundfile as sf
import torch
from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import Response
from google import genai
from google.genai import types
from pydantic import BaseModel, Field
from transformers import AutoTokenizer, VitsModel


# =========================================================
# ENVIRONMENT AND GEMINI CONFIGURATION
# =========================================================

BASE_DIR = Path(__file__).resolve().parent
BACKEND_DIR = BASE_DIR / "backend"
load_dotenv(BACKEND_DIR / ".env")

GEMINI_API_KEY = os.getenv("GEMINI_API_KEY", "").strip()
gemini_client = genai.Client(api_key=GEMINI_API_KEY) if GEMINI_API_KEY else None
GEMINI_TTS_MODEL = os.getenv("GEMINI_TTS_MODEL", "gemini-3.8-flash-tts")
GEMINI_KANNADA_VOICE = os.getenv("GEMINI_KANNADA_VOICE", "Kore")

# Local-first avoids a network round trip for every Kannada playback.
# Set GEMINI_TTS_FALLBACK=false in backend/.env to disable cloud fallback.
GEMINI_TTS_FALLBACK = (
    os.getenv("GEMINI_TTS_FALLBACK", "true").strip().lower()
    in {"1", "true", "yes", "on"}
)

# Keep CPU inference responsive on typical development laptops.
try:
    torch.set_num_threads(max(1, min(4, os.cpu_count() or 1)))
except RuntimeError:
    pass


# =========================================================
# FASTAPI
# =========================================================

app = FastAPI(title="Living Memory Voice Server")

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:5174",
        "http://127.0.0.1:5174",
    ],
    allow_credentials=True,
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["Content-Type", "Authorization", "Accept"],
)


# =========================================================
# LOCAL VOICE MODELS
# =========================================================

# English is supported through Meta's MMS-TTS English checkpoint.
# Models are loaded lazily on first use and cached in memory afterward.
MODEL_IDS = {
    "English": "facebook/mms-tts-eng",
    "Kannada": "facebook/mms-tts-kan",
    "Hindi": "facebook/mms-tts-hin",
    "Tamil": "facebook/mms-tts-tam",
    "Malayalam": "facebook/mms-tts-mal",
}

# language -> (tokenizer, model, device)
loaded_models: Dict[str, Tuple[AutoTokenizer, VitsModel, torch.device]] = {}


def load_local_model(language: str):
    """Load a locally cached MMS-TTS model once and reuse it."""
    if language not in MODEL_IDS:
        raise ValueError(f"Unsupported TTS language: {language}")

    if language in loaded_models:
        return loaded_models[language]

    model_id = MODEL_IDS[language]
    print(f"[TTS] Loading local model for {language}: {model_id}")

    tokenizer = AutoTokenizer.from_pretrained(
        model_id,
        local_files_only=True,
    )
    model = VitsModel.from_pretrained(
        model_id,
        local_files_only=True,
    )

    device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
    model.to(device)
    model.eval()

    loaded_models[language] = (tokenizer, model, device)
    print(f"[TTS] Local {language} model loaded on {device}")
    return loaded_models[language]


# =========================================================
# REQUEST MODEL
# =========================================================

class SpeechRequest(BaseModel):
    text: str = Field(min_length=1, max_length=1500)
    language: str = "Kannada"


# =========================================================
# GEMINI KANNADA FALLBACK
# =========================================================

def generate_gemini_kannada(text: str) -> bytes:
    """Generate Kannada speech with Gemini if local inference is unavailable."""
    if gemini_client is None:
        raise RuntimeError("Gemini API key is not configured.")

    prompt = f"""Speak the following text in natural, clear Kannada.
Use a warm, gentle and friendly voice. Speak slowly and clearly for elderly listeners.
Read the supplied Kannada text verbatim. Do not translate, summarize, explain, or add words.

Text to speak:
{text}
"""

    response = gemini_client.models.generate_content(
        model=GEMINI_TTS_MODEL,
        contents=prompt,
        config=types.GenerateContentConfig(
            response_modalities=["AUDIO"],
            speech_config=types.SpeechConfig(
                voice_config=types.VoiceConfig(
                    prebuilt_voice_config=types.PrebuiltVoiceConfig(
                        voice_name=GEMINI_KANNADA_VOICE
                    )
                )
            ),
        ),
    )

    for candidate in response.candidates or []:
        content = candidate.content
        if content is None:
            continue
        for part in content.parts or []:
            inline_data = part.inline_data
            if inline_data is None or not inline_data.data:
                continue

            audio_data = inline_data.data
            if isinstance(audio_data, str):
                import base64
                audio_data = base64.b64decode(audio_data)

            mime_type = (inline_data.mime_type or "").lower()
            if mime_type and not mime_type.startswith("audio/"):
                raise RuntimeError(f"Gemini returned unexpected media type: {mime_type}")
            return bytes(audio_data)

    raise RuntimeError("Gemini did not return audio data.")


# =========================================================
# HEALTH CHECK
# =========================================================

@app.get("/tts/health")
def health():
    return {
        "status": "healthy",
        "languages": list(MODEL_IDS.keys()),
        "mode": "local-first; Gemini fallback for Kannada",
        "local_models_loaded": list(loaded_models.keys()),
        "gemini_configured": gemini_client is not None,
        "gemini_fallback_enabled": GEMINI_TTS_FALLBACK,
        "gemini_model": GEMINI_TTS_MODEL if gemini_client is not None else None,
    }


# =========================================================
# LOCAL VOICE GENERATION
# =========================================================

def generate_local_voice(text: str, language: str) -> bytes:
    """Generate WAV speech using a cached local MMS-TTS model."""
    tokenizer, model, device = load_local_model(language)
    inputs = tokenizer(text, return_tensors="pt")
    inputs = {key: value.to(device) for key, value in inputs.items()}

    with torch.inference_mode():
        waveform = model(**inputs).waveform[0].detach().cpu().numpy()

    audio_buffer = BytesIO()
    sf.write(
        audio_buffer,
        waveform,
        model.config.sampling_rate,
        format="WAV",
        subtype="PCM_16",
    )
    return audio_buffer.getvalue()


# =========================================================
# OPTIONAL STARTUP PRELOAD
# =========================================================

@app.on_event("startup")
def preload_kannada_voice():
    """Warm the local Kannada model so the first Listen click is faster."""
    try:
        load_local_model("Kannada")
        print("[TTS] Kannada local voice is ready.")
    except Exception as error:
        # Do not prevent the server from starting; Gemini remains available
        # as a fallback if the local model is not installed/cached.
        print("[TTS] Kannada local model preload skipped:", error)
        if gemini_client is None or not GEMINI_TTS_FALLBACK:
            print("[TTS] Install/cache facebook/mms-tts-kan to enable local Kannada voice.")


# =========================================================
# SPEAK ENDPOINT
# =========================================================

@app.post("/tts/speak")
def speak(data: SpeechRequest):
    language = data.language.strip()
    text = data.text.strip()

    if not text:
        raise HTTPException(status_code=400, detail="Text cannot be empty.")

    if language not in MODEL_IDS:
        raise HTTPException(
            status_code=400,
            detail="Supported languages: English, Kannada, Hindi, Tamil and Malayalam. "
                   "Download the matching facebook/mms-tts model before using local_files_only mode.",
        )

    # Local-first for Kannada: avoids slow remote Gemini generation on normal use.
    try:
        print(f"[TTS] Generating local {language} voice")
        audio_bytes = generate_local_voice(text, language)
        return Response(
            content=audio_bytes,
            media_type="audio/wav",
            headers={
                "Cache-Control": "no-store",
                "X-TTS-Engine": "local-mms",
            },
        )
    except Exception as local_error:
        print(f"[TTS] Local {language} voice error: {local_error}")
        traceback.print_exc()

    # Remote fallback is only attempted for Kannada, and only when enabled.
    if language == "Kannada" and gemini_client is not None and GEMINI_TTS_FALLBACK:
        try:
            print("[TTS] Trying Gemini Kannada fallback")
            audio_bytes = generate_gemini_kannada(text)
            print("[TTS] Gemini Kannada fallback succeeded")
            return Response(
                content=audio_bytes,
                media_type="audio/wav",
                headers={
                    "Cache-Control": "no-store",
                    "X-TTS-Engine": "gemini-fallback",
                },
            )
        except Exception as gemini_error:
            print("[TTS] Gemini fallback error:", gemini_error)
            traceback.print_exc()

    raise HTTPException(
        status_code=500,
        detail=(
            f"{language} voice generation failed. Check the TTS terminal and make sure "
            f"{MODEL_IDS[language]} is downloaded in this Python environment."
        ),
    )
