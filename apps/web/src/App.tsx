import { Clipboard, FileAudio, Loader2, Mic2, UploadCloud } from "lucide-react";
import { ChangeEvent, FormEvent, useMemo, useState } from "react";

type TranscriptSegment = {
  start: number;
  end: number;
  text: string;
};

type TranscriptResult = {
  language: string;
  languageProbability: number;
  duration: number;
  text: string;
  segments: TranscriptSegment[];
};

const acceptedFileTypes = "video/mp4,video/quicktime,audio/mpeg,audio/mp4,audio/wav,audio/x-m4a";
const whisperApiUrl = import.meta.env.VITE_WHISPER_API_URL ?? "http://localhost:8000";

function formatTimestamp(seconds: number) {
  const minutes = Math.floor(seconds / 60);
  const remainder = Math.floor(seconds % 60);
  return `${minutes}:${remainder.toString().padStart(2, "0")}`;
}

export function App() {
  const [file, setFile] = useState<File | null>(null);
  const [result, setResult] = useState<TranscriptResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [copyLabel, setCopyLabel] = useState("Copy");

  const fileSummary = useMemo(() => {
    if (!file) return "MP4, MOV, M4A, MP3, or WAV";
    const sizeInMb = file.size / 1024 / 1024;
    return `${file.name} - ${sizeInMb.toFixed(1)} MB`;
  }, [file]);

  function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    setError(null);
    setResult(null);
    setFile(event.target.files?.[0] ?? null);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!file) {
      setError("Choose a Loom video or audio file first.");
      return;
    }

    setError(null);
    setResult(null);
    setIsTranscribing(true);

    const formData = new FormData();
    formData.append("file", file);

    try {
      const response = await fetch(`${whisperApiUrl}/transcribe`, {
        method: "POST",
        body: formData
      });
      const payload = await response.json();

      if (!response.ok) {
        throw new Error(payload.detail ?? "Transcription failed.");
      }

      setResult(payload);
    } catch (requestError) {
      const message =
        requestError instanceof Error
          ? requestError.message
          : "Whisper service is not reachable. Check Docker Compose logs.";
      setError(message);
    } finally {
      setIsTranscribing(false);
    }
  }

  async function copyTranscript() {
    if (!result?.text) return;

    await navigator.clipboard.writeText(result.text);
    setCopyLabel("Copied");
    window.setTimeout(() => setCopyLabel("Copy"), 1400);
  }

  return (
    <main className="shell">
      <section className="workspace" aria-labelledby="page-title">
        <div className="intro">
          <div className="mark" aria-hidden="true">
            <Mic2 size={24} />
          </div>
          <div>
            <p className="eyebrow">Local Whisper practice lab</p>
            <h1 id="page-title">Speaking Coach</h1>
          </div>
        </div>

        <div className="layout">
          <form className="upload-panel" onSubmit={handleSubmit}>
            <label className="drop-zone">
              <input type="file" accept={acceptedFileTypes} onChange={handleFileChange} />
              <UploadCloud size={32} />
              <span>Upload a Loom recording</span>
              <small>{fileSummary}</small>
            </label>

            <button className="primary-action" type="submit" disabled={isTranscribing}>
              {isTranscribing ? <Loader2 className="spin" size={18} /> : <FileAudio size={18} />}
              {isTranscribing ? "Transcribing..." : "Transcribe"}
            </button>

            {error ? <p className="error-message">{error}</p> : null}
          </form>

          <section className="transcript-panel" aria-label="Transcript result">
            <div className="panel-header">
              <div>
                <p className="eyebrow">Transcript</p>
                <h2>{result ? `${Math.round(result.duration)} seconds` : "Ready when you are"}</h2>
              </div>
              <button
                className="icon-action"
                type="button"
                disabled={!result?.text}
                onClick={copyTranscript}
                aria-label="Copy transcript"
                title="Copy transcript"
              >
                <Clipboard size={18} />
                <span>{copyLabel}</span>
              </button>
            </div>

            {result ? (
              <>
                <div className="transcript-text">{result.text}</div>
                <div className="segments">
                  {result.segments.map((segment) => (
                    <article className="segment" key={`${segment.start}-${segment.end}`}>
                      <time>
                        {formatTimestamp(segment.start)} - {formatTimestamp(segment.end)}
                      </time>
                      <p>{segment.text}</p>
                    </article>
                  ))}
                </div>
              </>
            ) : (
              <div className="empty-state">
                Your transcript will appear here after the local Whisper service finishes.
              </div>
            )}
          </section>
        </div>
      </section>
    </main>
  );
}

