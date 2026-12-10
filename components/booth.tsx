"use client";

import { useEffect, useRef, useState } from "react";

type BoothProps = {
  mode: "frame" | "strip";
  cameraRequest: Promise<MediaStream>;
  onRetry: () => void;
  onClose: () => void;
  onSave: (blobs: Blob[]) => Promise<void>;
};

export function requestCamera(): Promise<MediaStream> {
  if (!navigator.mediaDevices?.getUserMedia) {
    return Promise.reject(new DOMException("This browser has no camera.", "NotSupportedError"));
  }
  return navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: "user" } }).catch((error: unknown) => {
    const name = error instanceof DOMException ? error.name : "";
    if (name === "OverconstrainedError") {
      return navigator.mediaDevices.getUserMedia({ audio: false, video: true });
    }
    throw error;
  });
}

function cameraMessage(error: unknown): string {
  const name = error instanceof DOMException ? error.name : "";
  if (name === "NotAllowedError" || name === "PermissionDeniedError") {
    return "The browser blocked the camera. Use the camera icon in the address bar, choose Allow, then try again.";
  }
  if (name === "NotFoundError") return "No camera was found on this device.";
  if (name === "NotReadableError" || name === "TrackStartError") {
    return "Something else is using the camera. Close it, then try again.";
  }
  if (name === "SecurityError") return "The camera needs this page on localhost or https.";
  if (name === "NotSupportedError") return "This browser cannot open a camera. Try Chrome or Safari.";
  return "The camera did not start. Try again.";
}

const wait = (ms: number) => new Promise((resolve) => window.setTimeout(resolve, ms));

export function Booth({ mode, cameraRequest, onRetry, onClose, onSave }: BoothProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const alive = useRef(true);
  const [camError, setCamError] = useState<string | null>(null);
  const [camReady, setCamReady] = useState(false);
  const [count, setCount] = useState<number | null>(null);
  const [flash, setFlash] = useState(false);
  const [previews, setPreviews] = useState<string[]>([]);
  const [pending, setPending] = useState<Blob[]>([]);
  const [busy, setBusy] = useState(false);
  const [shooting, setShooting] = useState(false);

  useEffect(() => {
    let cancelled = false;
    let stream: MediaStream | null = null;
    setCamError(null);
    setCamReady(false);
    cameraRequest
      .then(async (next) => {
        if (cancelled) {
          next.getTracks().forEach((track) => track.stop());
          return;
        }
        stream = next;
        streamRef.current = next;
        const video = videoRef.current;
        if (!video) return;
        video.srcObject = next;
        await video.play();
        if (!cancelled) setCamReady(true);
      })
      .catch((error: unknown) => {
        if (!cancelled) setCamError(cameraMessage(error));
      });
    return () => {
      cancelled = true;
      stream?.getTracks().forEach((track) => track.stop());
      if (streamRef.current === stream) streamRef.current = null;
    };
  }, [cameraRequest]);

  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);

  function capture(): Blob | null {
    const video = videoRef.current;
    if (!video || video.videoWidth === 0) return null;
    const canvas = document.createElement("canvas");
    canvas.width = 720;
    canvas.height = 540;
    const context = canvas.getContext("2d");
    if (!context) return null;
    context.translate(canvas.width, 0);
    context.scale(-1, 1);
    context.drawImage(video, 0, 0, canvas.width, canvas.height);
    const url = canvas.toDataURL("image/jpeg", 0.86);
    const binary = atob(url.split(",")[1] ?? "");
    const bytes = new Uint8Array(binary.length);
    for (let index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index);
    return new Blob([bytes], { type: "image/jpeg" });
  }

  async function shoot() {
    if (shooting || busy) return;
    setShooting(true);
    setPreviews([]);
    setPending([]);
    const shots = mode === "strip" ? 3 : 1;
    const taken: Blob[] = [];
    const urls: string[] = [];
    for (let shot = 0; shot < shots; shot += 1) {
      for (let tick = 3; tick >= 1; tick -= 1) {
        setCount(tick);
        await wait(650);
        if (!alive.current) return;
      }
      setCount(null);
      setFlash(true);
      const blob = capture();
      await wait(120);
      setFlash(false);
      if (!blob) {
        setCamError("The camera never started. Check the permission and try again.");
        setShooting(false);
        return;
      }
      taken.push(blob);
      urls.push(URL.createObjectURL(blob));
      setPreviews([...urls]);
      if (shot < shots - 1) await wait(520);
    }
    setPending(taken);
    setShooting(false);
  }

  async function hang() {
    if (pending.length === 0) return;
    setBusy(true);
    try {
      await onSave(pending);
      onClose();
    } finally {
      if (alive.current) setBusy(false);
    }
  }

  const title = mode === "strip" ? "Photo strip" : "Selfie frame";
  const action = mode === "strip" ? "Shoot three" : "Take the selfie";

  return (
    <div className="booth-backdrop" role="dialog" aria-modal="true" aria-label={title}>
      <div className="booth">
        <div className="booth-top">
          <div>
            <p className="eyebrow">{mode === "strip" ? "Three bad decisions" : "A face goes here"}</p>
            <h2>{title}</h2>
          </div>
          <button type="button" className="text-button" onClick={onClose}>
            Close
          </button>
        </div>
        <div className="booth-stage">
          <video ref={videoRef} playsInline muted className={previews.length > 0 && !shooting ? "hidden-video" : ""} />
          {previews.length > 0 && !shooting ? (
            <div className={mode === "strip" ? "booth-strip" : "booth-still"}>
              {previews.map((src) => (
                <img key={src} src={src} alt="" />
              ))}
            </div>
          ) : null}
          {count !== null ? <div className="countdown">{count}</div> : null}
          {flash ? <div className="flash" /> : null}
        </div>
        {camError ? <p className="booth-error">{camError}</p> : null}
        <div className="booth-actions">
          {camError ? (
            <>
              <button type="button" className="primary" onClick={onRetry}>
                Try the camera again
              </button>
              <label className="primary file-pick">
                Choose a photo
                <input
                  type="file"
                  accept="image/*"
                  capture="user"
                  multiple={mode === "strip"}
                  onChange={(event) => {
                    const files = [...(event.target.files ?? [])].slice(0, mode === "strip" ? 3 : 1);
                    if (files.length === 0) return;
                    void onSave(files).then(() => onClose());
                  }}
                />
              </label>
            </>
          ) : (
            <button type="button" className="primary" onClick={() => void shoot()} disabled={shooting || busy || !camReady}>
              {pending.length > 0 ? "Reshoot" : camReady ? action : "Starting the camera…"}
            </button>
          )}
          <button type="button" className="primary hang" onClick={() => void hang()} disabled={pending.length === 0 || busy}>
            {busy ? "Hanging…" : "Hang it up"}
          </button>
        </div>
      </div>
    </div>
  );
}
