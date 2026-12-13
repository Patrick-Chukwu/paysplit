"use client";

import { useMutation } from "@tanstack/react-query";
import { RotateCcwIcon } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { FormAlert } from "@/components/ui/form-alert";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PendingButton } from "@/components/ui/pending-button";
import { uploadSelfie } from "../api";
import { toKycFormError } from "../errors";
import { useRefreshOnboarding } from "../hooks";
import { imageFileSchema } from "../schemas";

type Phase =
  | { kind: "starting" }
  | { kind: "camera"; stream: MediaStream }
  | { kind: "fallback"; reason: string }
  | { kind: "preview"; photo: Blob; url: string; from: "camera" | "file" };

// Large enough for a face match, small enough to stay well under the API's 2MB limit.
const CAPTURE_WIDTH = 720;
const JPEG_QUALITY = 0.9;

function stopStream(stream: MediaStream) {
  stream.getTracks().forEach((track) => track.stop());
}

/** Draws the current video frame to a canvas and encodes it as a JPEG. */
function captureFrame(video: HTMLVideoElement): Promise<Blob> {
  const scale = Math.min(1, CAPTURE_WIDTH / video.videoWidth);
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(video.videoWidth * scale);
  canvas.height = Math.round(video.videoHeight * scale);
  canvas.getContext("2d")?.drawImage(video, 0, 0, canvas.width, canvas.height);
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("Could not capture the photo."))), "image/jpeg", JPEG_QUALITY);
  });
}

function cameraErrorReason(error: unknown): string {
  if (error instanceof DOMException && (error.name === "NotAllowedError" || error.name === "SecurityError")) {
    return "Camera access was blocked, so we cannot take your photo here. You can allow the camera in your browser settings and try again, or upload a clear selfie instead.";
  }
  if (error instanceof DOMException && (error.name === "NotFoundError" || error.name === "OverconstrainedError")) {
    return "We could not find a camera on this device. Upload a clear selfie instead.";
  }
  return "We could not start your camera. Upload a clear selfie instead.";
}

/** Asks for the front camera and resolves to the phase to show: the live camera, or the upload fallback with the reason. */
async function openCamera(): Promise<Phase> {
  if (!navigator.mediaDevices?.getUserMedia) {
    return { kind: "fallback", reason: "Your browser cannot use the camera here. Upload a clear selfie instead." };
  }
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user" }, audio: false });
    return { kind: "camera", stream };
  } catch (cameraError) {
    return { kind: "fallback", reason: cameraErrorReason(cameraError) };
  }
}

/** The camera box with its oval face guide; everything outside the oval is faded. */
function CameraFrame({ children }: { children: ReactNode }) {
  return (
    <div className="relative aspect-4/3 w-full overflow-hidden rounded-2xl bg-gray-100 sm:aspect-camera">
      {children}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 flex items-center justify-center">
        <div className="aspect-4/5 h-4/5 rounded-[50%] border-4 border-green-500 shadow-face-guide" />
      </div>
    </div>
  );
}

/**
 * Step 3: a selfie taken with the camera, which starts as soon as the step
 * opens. If the camera is blocked or missing, the user is told why and can
 * upload a photo instead.
 */
export function LivenessStep({ onSubmitted }: { onSubmitted: () => void }) {
  const refresh = useRefreshOnboarding();
  const [phase, setPhase] = useState<Phase>({ kind: "starting" });
  const [error, setError] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const alertRef = useRef<HTMLDivElement>(null);
  const upload = useMutation({ mutationFn: uploadSelfie });

  async function startCamera() {
    setError(null);
    setPhase({ kind: "starting" });
    setPhase(await openCamera());
  }

  // The frame shows the camera straight away, so it starts when the step opens.
  useEffect(() => {
    let cancelled = false;
    void openCamera().then((next) => {
      if (!cancelled) {
        setPhase(next);
      } else if (next.kind === "camera") {
        stopStream(next.stream);
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  // Attach the stream once the video element exists, and stop the camera
  // whenever this phase ends, including when the user leaves the page.
  useEffect(() => {
    if (phase.kind !== "camera") return;
    const video = videoRef.current;
    if (video) {
      video.srcObject = phase.stream;
      void video.play().catch(() => undefined);
    }
    return () => stopStream(phase.stream);
  }, [phase]);

  useEffect(() => {
    if (phase.kind !== "preview") return;
    return () => URL.revokeObjectURL(phase.url);
  }, [phase]);

  useEffect(() => {
    if (error) alertRef.current?.focus();
  }, [error]);

  async function submit(photo: Blob) {
    setError(null);
    try {
      await upload.mutateAsync(photo);
      await refresh();
      onSubmitted();
    } catch (uploadError) {
      setError(toKycFormError(uploadError, "liveness").message);
    }
  }

  async function takeShot() {
    const video = videoRef.current;
    if (!video || video.videoWidth === 0) return;
    try {
      const photo = await captureFrame(video);
      setPhase({ kind: "preview", photo, url: URL.createObjectURL(photo), from: "camera" });
      await submit(photo);
    } catch {
      setError("We could not take the photo. Try again.");
    }
  }

  function chooseFile(file: File | undefined) {
    if (!file) return;
    const result = imageFileSchema.safeParse(file);
    if (!result.success) {
      setError(result.error.issues[0]?.message ?? "Choose a PNG or JPG photo.");
      return;
    }
    setError(null);
    setPhase({ kind: "preview", photo: file, url: URL.createObjectURL(file), from: "file" });
  }

  return (
    <div className="flex flex-1 flex-col gap-4">
      {error ? <FormAlert ref={alertRef}>{error}</FormAlert> : null}

      {phase.kind === "fallback" ? (
        <div className="flex flex-col gap-4">
          <p className="rounded-xl border border-warning/40 bg-warning/10 p-3 text-sm text-foreground">{phase.reason}</p>
          <div className="flex flex-col gap-2">
            <Label htmlFor="kyc-selfie-file" className="text-sm font-medium text-label">
              Selfie photo
            </Label>
            <Input
              id="kyc-selfie-file"
              type="file"
              accept="image/png,image/jpeg"
              capture="user"
              aria-describedby="kyc-selfie-hint"
              className="h-auto py-3"
              onChange={(event) => chooseFile(event.target.files?.[0])}
            />
            <p id="kyc-selfie-hint" className="text-sm text-slate-600">
              PNG or JPG, up to 2MB. Face the camera in good light with your whole face in the photo.
            </p>
          </div>
          <Button variant="link" className="self-start px-0" onClick={startCamera}>
            Try the camera again
          </Button>
        </div>
      ) : (
        <div className="flex flex-col items-center gap-5">
          <CameraFrame>
            {phase.kind === "preview" ? (
              // eslint-disable-next-line @next/next/no-img-element -- a local object URL, which next/image cannot optimise.
              <img src={phase.url} alt="Your selfie" className="size-full object-cover" />
            ) : (
              <>
                {/* Mirrored, which is what people expect when framing a selfie. */}
                <video ref={videoRef} playsInline muted aria-label="Camera preview" className="size-full -scale-x-100 object-cover" />
                {phase.kind === "starting" ? (
                  <p className="absolute inset-x-0 top-4 text-center text-sm text-slate-600">Starting camera…</p>
                ) : null}
              </>
            )}
          </CameraFrame>
          <p className="text-sm font-medium text-foreground">Position your face inside the oval</p>
        </div>
      )}

      <div className="mt-auto flex flex-col gap-3 pt-6 sm:flex-row">
        {phase.kind === "starting" || phase.kind === "camera" ? (
          <Button size="lg" className="flex-1" onClick={takeShot} disabled={phase.kind === "starting"}>
            Take shot
          </Button>
        ) : null}
        {phase.kind === "preview" && phase.from === "camera" ? (
          // A failed shot is retaken rather than sent again: the same frame would fail the same way.
          <PendingButton size="lg" className="flex-1" onClick={startCamera} pending={upload.isPending} pendingLabel="Checking your selfie…">
            <RotateCcwIcon aria-hidden="true" />
            Retake
          </PendingButton>
        ) : null}
        {phase.kind === "preview" && phase.from === "file" ? (
          <>
            <Button
              variant="outline"
              size="lg"
              className="flex-1 bg-card"
              disabled={upload.isPending}
              onClick={() => setPhase({ kind: "fallback", reason: "Choose another selfie." })}
            >
              Choose another
            </Button>
            <PendingButton size="lg" className="flex-1" onClick={() => submit(phase.photo)} pending={upload.isPending} pendingLabel="Checking your selfie…">
              Use this photo
            </PendingButton>
          </>
        ) : null}
      </div>
    </div>
  );
}
