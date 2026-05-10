# Speaking Coach

A local-first app for practicing spoken English with Loom recordings.

Version 1 focuses on one workflow:

1. Upload a Loom video or audio file.
2. Transcribe it locally with a Dockerized Whisper service.
3. Review and copy the transcript for grammar and speaking feedback.

## Requirements

- Docker Desktop
- Node.js 20+

## Run

```bash
docker compose up --build
```

Open `http://localhost:3000`.

The first transcription may take longer because the Whisper model is downloaded inside the Docker volume.

## Architecture

- `apps/web`: Vite React app for uploads and transcript review.
- `apps/whisper-api`: FastAPI service that runs `faster-whisper`.
- `docker-compose.yml`: Runs both services and keeps Whisper model files in a Docker volume.

## Model

The default model is `base.en`, configured in `docker-compose.yml`.

For better accuracy, change `WHISPER_MODEL` to `small.en`. It will be slower and use more disk space.
