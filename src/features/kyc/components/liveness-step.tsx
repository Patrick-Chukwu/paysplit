"use client";

import { useMutation } from "@tanstack/react-query";
import { CameraIcon, RotateCcwIcon, SunIcon, UserRoundIcon, GlassesIcon } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { FormAlert } from "@/components/ui/form-alert";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PendingButton } from "@/components/ui/pending-button";
import { uploadSelfie } from "../api";
import { toKycFormError } from "../errors";
import { useRefreshOnboarding } from "../hooks";
import { imageFileSchema } from "../schemas";
import { StepFrame } from "./step-frame";

type Phase =
  | { kind: "intro" }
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
    return "Camera access was blocked. You can allow it in your browser settings, or take a selfie with your device instead.";
  }
  if (error instanceof DOMException && (error.name === "NotFoundError" || error.name === "OverconstrainedError")) {
    return "We could not find a camera on this device. Take or choose a selfie instead.";
  }
  return "We could not start your camera. Take or choose a selfie instead.";
}

/** Step 3: a selfie, taken with the camera or, if that is unavailable, chosen from the device. */
export function LivenessStep() {
  const refresh = useRefreshOnboarding();
  const [phase, setPhase] = useState<Phase>({ kind: "intro" });
  const [error, setError] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const alertRef = useRef<HTMLDivElement>(null);
  const upload = useMutation({ mutationFn: uploadSelfie });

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

  async function startCamera() {
    setError(null);
    if (!navigator.mediaDevices?.getUserMedia) {
      setPhase({ kind: "fallback", reason: "Your browser cannot use the camera here. Take or choose a selfie instead." });
      return;
    }
    setPhase({ kind: "starting" });
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user" }, audio: false });
      setPhase({ kind: "camera", stream });
    } catch (cameraError) {
      setPhase({ kind: "fallback", reason: cameraErrorReason(cameraError) });
    }
  }

  async function takePhoto() {
    const video = videoRef.current;
    if (!video || video.videoWidth === 0) return;
    try {
      const photo = await captureFrame(video);
      setPhase({ kind: "preview", photo, url: URL.createObjectURL(photo), from: "camera" });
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

  async function submit(photo: Blob) {
    setError(null);
    try {
      await upload.mutateAsync(photo);
      await refresh();
    } catch (uploadError) {
      setError(toKycFormError(uploadError, "liveness").message);
    }
  }

  return (
    <StepFrame title="Biometric Liveness Verification" description="Ensure you are in good lighting. Look directly into the camera frame.">
      {error ? <FormAlert ref={alertRef}>{error}</FormAlert> : null}

      {phase.kind === "intro" || phase.kind === "starting" ? (
        <div className="flex flex-col gap-6">
          <ul className="flex flex-col gap-3 text-sm text-foreground">
            <li className="flex items-center gap-3">
              <SunIcon aria-hidden="true" className="size-5 shrink-0 text-primary" />
              Find good, even light, facing you rather than behind you.
            </li>
            <li className="flex items-center gap-3">
              <UserRoundIcon aria-hidden="true" className="size-5 shrink-0 text-primary" />
              Look straight at the camera with your whole face in the circle.
            </li>
            <li className="flex items-center gap-3">
              <GlassesIcon aria-hidden="true" className="size-5 shrink-0 text-primary" />
              Remove hats and sunglasses.
            </li>
          </ul>
          <p className="text-sm text-muted-foreground">Your browser will ask to use the camera. The photo is only used to verify your identity.</p>
          <PendingButton size="lg" className="w-full" onClick={startCamera} pending={phase.kind === "starting"} pendingLabel="Starting camera…">
            <CameraIcon aria-hidden="true" />
            Start camera
          </PendingButton>
        </div>
      ) : null}

      {phase.kind === "camera" ? (
        <div className="flex flex-col items-center gap-6">
          <div className="relative w-full overflow-hidden rounded-2xl bg-gray-100">
            {/* Mirrored like a mirror, which is what people expect when framing a selfie. */}
            <video ref={videoRef} playsInline muted aria-label="Camera preview" className="mx-auto aspect-[4/3] w-full -scale-x-100 object-cover" />
            <div aria-hidden="true" className="pointer-events-none absolute inset-0 flex items-center justify-center">
              <div className="aspect-square h-4/5 rounded-full border-4 border-green-500" />
            </div>
          </div>
          <p className="text-sm text-foreground">Position your face inside the circle.</p>
          <Button size="lg" className="w-full" onClick={takePhoto}>
            Take shot
          </Button>
        </div>
      ) : null}

      {phase.kind === "fallback" ? (
        <div className="flex flex-col gap-4">
          <p className="text-sm text-foreground">{phase.reason}</p>
          <div className="flex flex-col gap-2">
            <Label htmlFor="kyc-selfie-file" className="text-sm font-medium">
              Selfie photo
            </Label>
            <Input
              id="kyc-selfie-file"
              type="file"
              accept="image/png,image/jpeg"
              capture="user"
              className="h-auto py-3"
              onChange={(event) => chooseFile(event.target.files?.[0])}
            />
            <p className="text-sm text-muted-foreground">PNG or JPG, up to 2MB.</p>
          </div>
          <Button variant="link" className="self-start px-0" onClick={startCamera}>
            Try the camera again
          </Button>
        </div>
      ) : null}

      {phase.kind === "preview" ? (
        <div className="flex flex-col items-center gap-6">
          {/* eslint-disable-next-line @next/next/no-img-element -- a local object URL, which next/image cannot optimise. */}
          <img src={phase.url} alt="Your selfie" className="aspect-square w-56 rounded-full object-cover" />
          <div className="grid w-full gap-3 sm:grid-cols-2">
            <Button
              variant="outline"
              size="lg"
              onClick={() => (phase.from === "camera" ? startCamera() : setPhase({ kind: "fallback", reason: "Choose another selfie." }))}
              disabled={upload.isPending}
            >
              <RotateCcwIcon aria-hidden="true" />
              Retake
            </Button>
            <PendingButton size="lg" onClick={() => submit(phase.photo)} pending={upload.isPending} pendingLabel="Checking your selfie…">
              Use this photo
            </PendingButton>
          </div>
        </div>
      ) : null}
    </StepFrame>
  );
}
