# backend/main.py
import os
import uuid
import asyncio
import tempfile
from typing import Dict, Any

from fastapi import FastAPI, UploadFile, File, HTTPException
from fastapi.middleware.cors import CORSMiddleware

import torch
import librosa
from transformers import pipeline

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)

# In-memory job store (dev)
JOBS: Dict[str, Dict[str, Any]] = {}

print("Loading Whisper model... please wait.")
device = 0 if torch.cuda.is_available() else -1
pipe = pipeline(
    "automatic-speech-recognition",
    model="openai/whisper-tiny",
    device=device
)
print("Whisper loaded.")

def transcribe_file(path: str) -> str:
    # Load audio
    # librosa will decode many formats; if m4a fails, we’ll switch to ffmpeg approach
    y, sr = librosa.load(path, sr=16000, mono=True)
    result = pipe(y)
    text = (result.get("text") or "").strip()
    return text

def build_soap(transcript: str) -> Dict[str, str]:
    t = (transcript or "").strip()
    if not t:
        return {"subjective": "—", "objective": "—", "assessment": "—", "plan": "—"}

    return {
        "subjective": t,
        "objective": "—",
        "assessment": "—",
        "plan": "—",
    }
    
async def run_transcription(job_id: str, path: str):
    try:
        JOBS[job_id]["status"] = "processing"
        text = await asyncio.to_thread(transcribe_file, path)
        JOBS[job_id]["status"] = "done"
        JOBS[job_id]["transcript"] = text
        JOBS[job_id]["soap"] = build_soap(text)
    except Exception as e:
        JOBS[job_id]["status"] = "error"
        JOBS[job_id]["error"] = str(e)
        JOBS[job_id]["transcript"] = ""
        JOBS[job_id]["soap"] = build_soap("")
    finally:
        try:
            os.remove(path)
        except:
            pass

@app.post("/api/transcriptions")
async def create_transcription(audio: UploadFile = File(...)):
    job_id = str(uuid.uuid4())
    JOBS[job_id] = {"status": "queued", "transcript": "", "soap": None}

    suffix = os.path.splitext(audio.filename or "")[1] or ".m4a"
    fd, tmp_path = tempfile.mkstemp(suffix=suffix)
    os.close(fd)

    content = await audio.read()
    with open(tmp_path, "wb") as f:
        f.write(content)

    asyncio.create_task(run_transcription(job_id, tmp_path))
    return {"job_id": job_id}

@app.get("/api/transcriptions/{job_id}")
async def get_transcription(job_id: str):
    job = JOBS.get(job_id)
    if not job:
        raise HTTPException(status_code=404, detail="job not found")
    return job