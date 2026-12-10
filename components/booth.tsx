"use client";

import { useEffect, useRef, useState } from "react";

type BoothProps = {
  mode: "frame" | "strip";
  onClose: () => void;
  onSave: (blobs: Blob[]) => Promise<void>;
};

const wait = (ms: number) => new Promise((resolve) => window.setTimeout(resolve, ms));

export function Booth({ mode, onClose, onSave }: BoothProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const alive = useRef(true);
  const [camError, setCamError] = useState<string | null>(null);
  const [count, setCount] = useState<number | null>(null);
  const [flash, setFlash] = useState(false);
  const [previews, setPreviews] = useState<string[]>([]);
  const [pending, setPending] = useState<Blob[]>([]);
  const [busy, setBusy] = useState(false);
  const [shooting, setShooting] = useState(false);

  useEffect(() => {
    alive.current = true;
    let stream: MediaStream | null = null;
    (async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: "user", width: { ideal: 960 }, height: { ideal: 720 } },
          audio: false,
        });
        if (!alive.current) {
          stream.getTracks().forEach((track) => track.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
        }
      } catch {
        if (alive.current) setCamError("Camera is blocked. Allow it, then try the frame again.");
      }
    })();
    return () => {
      alive.current = false;
      stream?.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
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
          <button type="button" className="primary" onClick={() => void shoot()} disabled={shooting || busy || Boolean(camError)}>
            {pending.length > 0 ? "Reshoot" : action}
          </button>
          <button type="button" className="primary hang" onClick={() => void hang()} disabled={pending.length === 0 || busy}>
            {busy ? "Hanging…" : "Hang it up"}
          </button>
        </div>
      </div>
    </div>
  );
}
