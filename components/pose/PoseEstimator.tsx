"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Camera, CameraOff, Dumbbell, Loader2, RotateCcw, Save } from "lucide-react";
import { toast } from "sonner";
import { useTranslation } from "react-i18next";

// ─── Types ────────────────────────────────────────────────────────────────────

interface NormalizedLandmark {
  x: number;
  y: number;
  z: number;
  visibility?: number;
}

interface ExerciseConfig {
  labelKey: string;
  /** MediaPipe landmark indices [A, B, C] — angle measured at B */
  landmarks: [number, number, number];
  downAngle: number;
  upAngle: number;
  /** true = rep counted going UP from DOWN (squat, push-up); false = rep counted going DOWN */
  repOnUp: boolean;
  cues: { goodKey: string; tipKey: string };
}

// MediaPipe PoseLandmarker indices
const MP = {
  LEFT_SHOULDER: 11, RIGHT_SHOULDER: 12,
  LEFT_ELBOW: 13,    RIGHT_ELBOW: 14,
  LEFT_WRIST: 15,    RIGHT_WRIST: 16,
  LEFT_HIP: 23,      RIGHT_HIP: 24,
  LEFT_KNEE: 25,     RIGHT_KNEE: 26,
  LEFT_ANKLE: 27,    RIGHT_ANKLE: 28,
};

const EXERCISES: Record<string, ExerciseConfig> = {
  squat: {
    labelKey: "pose.squat",
    landmarks: [MP.LEFT_HIP, MP.LEFT_KNEE, MP.LEFT_ANKLE],
    downAngle: 90, upAngle: 160, repOnUp: true,
    cues: { goodKey: "pose.squat.good", tipKey: "pose.squat.tip" },
  },
  pushup: {
    labelKey: "pose.pushup",
    landmarks: [MP.LEFT_SHOULDER, MP.LEFT_ELBOW, MP.LEFT_WRIST],
    downAngle: 80, upAngle: 150, repOnUp: true,
    cues: { goodKey: "pose.pushup.good", tipKey: "pose.pushup.tip" },
  },
  bicep_curl: {
    labelKey: "pose.bicepCurl",
    landmarks: [MP.LEFT_SHOULDER, MP.LEFT_ELBOW, MP.LEFT_WRIST],
    downAngle: 140, upAngle: 50, repOnUp: false,
    cues: { goodKey: "pose.bicepCurl.good", tipKey: "pose.bicepCurl.tip" },
  },
  lunge: {
    labelKey: "pose.lunge",
    landmarks: [MP.LEFT_HIP, MP.LEFT_KNEE, MP.LEFT_ANKLE],
    downAngle: 90, upAngle: 160, repOnUp: true,
    cues: { goodKey: "pose.lunge.good", tipKey: "pose.lunge.tip" },
  },
};

// MediaPipe skeleton connections
const CONNECTIONS: [number, number][] = [
  [11, 13], [13, 15], // left arm
  [12, 14], [14, 16], // right arm
  [11, 12],           // shoulders
  [11, 23], [12, 24], // torso
  [23, 24],           // hips
  [23, 25], [25, 27], // left leg
  [24, 26], [26, 28], // right leg
];

// ─── Helpers ──────────────────────────────────────────────────────────────────

function calcAngle(a: NormalizedLandmark, b: NormalizedLandmark, c: NormalizedLandmark): number {
  const radians =
    Math.atan2(c.y - b.y, c.x - b.x) - Math.atan2(a.y - b.y, a.x - b.x);
  let angle = Math.abs((radians * 180) / Math.PI);
  if (angle > 180) angle = 360 - angle;
  return angle;
}

function drawSkeleton(
  ctx: CanvasRenderingContext2D,
  landmarks: NormalizedLandmark[],
  w: number,
  h: number,
  activeIndices: [number, number, number],
) {
  const px = (lm: NormalizedLandmark) => ({ x: lm.x * w, y: lm.y * h });

  // Connections
  ctx.lineWidth = 2;
  ctx.strokeStyle = "rgba(99,102,241,0.75)";
  for (const [i, j] of CONNECTIONS) {
    const a = landmarks[i];
    const b = landmarks[j];
    if (!a || !b) continue;
    if ((a.visibility ?? 1) < 0.3 || (b.visibility ?? 1) < 0.3) continue;
    const pa = px(a);
    const pb = px(b);
    ctx.beginPath();
    ctx.moveTo(pa.x, pa.y);
    ctx.lineTo(pb.x, pb.y);
    ctx.stroke();
  }

  // Landmarks
  for (let i = 0; i < landmarks.length; i++) {
    const lm = landmarks[i];
    if (!lm || (lm.visibility ?? 1) < 0.3) continue;
    const { x, y } = px(lm);
    const isActive = (activeIndices as number[]).includes(i);
    ctx.beginPath();
    ctx.arc(x, y, isActive ? 8 : 4, 0, 2 * Math.PI);
    ctx.fillStyle = isActive ? "#f59e0b" : "rgba(99,102,241,0.9)";
    ctx.fill();
  }
}

// ─── Component ────────────────────────────────────────────────────────────────

interface PoseEstimatorProps {
  onSessionSaved?: () => void;
}

export default function PoseEstimator({ onSessionSaved }: PoseEstimatorProps) {
  const { t } = useTranslation();
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const landmarkerRef = useRef<any>(null);
  const animRef = useRef<number>(0);
  const stageRef = useRef<"up" | "down" | null>(null);
  const repsRef = useRef(0);
  const lastVideoTimeRef = useRef(-1);

  const [exercise, setExercise] = useState("squat");
  const [isLoading, setIsLoading] = useState(false);
  const [isRunning, setIsRunning] = useState(false);
  const [reps, setReps] = useState(0);
  const [angle, setAngle] = useState<number | null>(null);
  const [feedback, setFeedback] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  const config = EXERCISES[exercise];

  // ── Start ─────────────────────────────────────────────────────────────────

  const startSession = useCallback(async () => {
    setIsLoading(true);
    try {
      const { PoseLandmarker, FilesetResolver } = await import("@mediapipe/tasks-vision");

      const vision = await FilesetResolver.forVisionTasks(
        "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm"
      );

      landmarkerRef.current = await PoseLandmarker.createFromOptions(vision, {
        baseOptions: {
          modelAssetPath:
            "https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task",
          delegate: "GPU",
        },
        runningMode: "VIDEO",
        numPoses: 1,
      });

      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: 640, height: 480, facingMode: "user" },
      });

      if (!videoRef.current) return;
      videoRef.current.srcObject = stream;
      await videoRef.current.play();

      stageRef.current = null;
      repsRef.current = 0;
      lastVideoTimeRef.current = -1;
      setReps(0);
      setFeedback(config.cues.tipKey);
      setIsRunning(true);
    } catch (err) {
      console.error("Pose session error:", err);
      toast.error(t("pose.cameraError"));
    } finally {
      setIsLoading(false);
    }
  }, [config.cues.tip]);

  // ── Detection loop ────────────────────────────────────────────────────────

  useEffect(() => {
    if (!isRunning) return;

    const loop = () => {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      const landmarker = landmarkerRef.current;

      if (!video || !canvas || !landmarker || video.readyState < 2) {
        animRef.current = requestAnimationFrame(loop);
        return;
      }

      // Only process new frames
      if (video.currentTime === lastVideoTimeRef.current) {
        animRef.current = requestAnimationFrame(loop);
        return;
      }
      lastVideoTimeRef.current = video.currentTime;

      const w = video.videoWidth;
      const h = video.videoHeight;
      canvas.width = w;
      canvas.height = h;

      const ctx = canvas.getContext("2d");
      if (!ctx) { animRef.current = requestAnimationFrame(loop); return; }

      ctx.clearRect(0, 0, w, h);

      const result = landmarker.detectForVideo(video, performance.now());
      const landmarks: NormalizedLandmark[] = result?.landmarks?.[0] ?? [];

      if (landmarks.length > 0) {
        drawSkeleton(ctx, landmarks, w, h, config.landmarks);

        const [iA, iB, iC] = config.landmarks;
        const lmA = landmarks[iA];
        const lmB = landmarks[iB];
        const lmC = landmarks[iC];

        if (lmA && lmB && lmC &&
          (lmA.visibility ?? 1) > 0.3 &&
          (lmB.visibility ?? 1) > 0.3 &&
          (lmC.visibility ?? 1) > 0.3) {
          const currentAngle = calcAngle(lmA, lmB, lmC);
          setAngle(Math.round(currentAngle));

          // Rep counter state machine
          if (config.repOnUp) {
            if (currentAngle < config.downAngle) {
              if (stageRef.current !== "down") setFeedback(config.cues.goodKey);
              stageRef.current = "down";
            }
            if (currentAngle > config.upAngle && stageRef.current === "down") {
              stageRef.current = "up";
              repsRef.current += 1;
              setReps(repsRef.current);
              setFeedback(config.cues.tipKey);
            }
          } else {
            if (currentAngle > config.downAngle) stageRef.current = "down";
            if (currentAngle < config.upAngle && stageRef.current === "down") {
              stageRef.current = "up";
              repsRef.current += 1;
              setReps(repsRef.current);
              setFeedback(config.cues.goodKey);
            }
          }

          // Draw angle label
          const bx = lmB.x * w;
          const by = lmB.y * h;
          ctx.fillStyle = "#f59e0b";
          ctx.font = "bold 18px sans-serif";
          ctx.fillText(`${Math.round(currentAngle)}°`, bx + 12, by - 8);
        }
      }

      animRef.current = requestAnimationFrame(loop);
    };

    animRef.current = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animRef.current);
  }, [isRunning, config]);

  // ── Stop ─────────────────────────────────────────────────────────────────

  const stopSession = useCallback(() => {
    cancelAnimationFrame(animRef.current);
    const stream = videoRef.current?.srcObject as MediaStream | null;
    stream?.getTracks().forEach((t) => t.stop());
    if (videoRef.current) videoRef.current.srcObject = null;
    setIsRunning(false);
    setAngle(null);
  }, []);

  useEffect(() => () => stopSession(), [stopSession]);

  // ── Save ──────────────────────────────────────────────────────────────────

  const saveSession = useCallback(async () => {
    if (repsRef.current === 0) { toast.error(t("pose.noReps")); return; }
    setIsSaving(true);
    try {
      const res = await fetch("/api/workouts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: `${t(config.labelKey)} — ${t("pose.sessionTitle")}`,
          notes: t("pose.sessionNotes"),
          loggedAt: new Date().toISOString(),
          exercises: [{
            name: t(config.labelKey), sets: 1,
            reps: String(repsRef.current),
            duration: null, rest: null, order: 0,
          }],
        }),
      });
      if (!res.ok) throw new Error("Save failed");
      toast.success(t("pose.saved", { reps: repsRef.current, exercise: t(config.labelKey) }));
      onSessionSaved?.();
    } catch {
      toast.error(t("pose.saveFailed"));
    } finally {
      setIsSaving(false);
    }
  }, [config, onSessionSaved]);

  const resetReps = () => {
    repsRef.current = 0;
    stageRef.current = null;
    setReps(0);
    setFeedback(config.cues.tipKey);
  };

  // ─── Render ───────────────────────────────────────────────────────────────

  return (
    <Card className="bg-card border-border shadow-premium">
      <CardHeader className="border-b border-border pb-4">
        <CardTitle className="text-lg flex items-center gap-2">
          <Camera className="w-5 h-5 text-primary" /> {t("pose.title")}
        </CardTitle>
        <p className="text-xs text-muted-foreground mt-1">
          {t("pose.subtitle")}
        </p>
      </CardHeader>

      <CardContent className="pt-4 space-y-4">
        {/* Controls */}
        <div className="flex items-center gap-3 flex-wrap">
          <Select value={exercise} onValueChange={(v) => { setExercise(v); resetReps(); }} disabled={isRunning}>
            <SelectTrigger className="w-44 bg-secondary border-border">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {Object.entries(EXERCISES).map(([k, v]) => (
                <SelectItem key={k} value={k}>{t(v.labelKey)}</SelectItem>
              ))}
            </SelectContent>
          </Select>

          {!isRunning ? (
            <Button onClick={startSession} disabled={isLoading} className="gap-2">
              {isLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Camera className="w-4 h-4" />}
              {isLoading ? t("pose.loadingModel") : t("pose.startCamera")}
            </Button>
          ) : (
            <Button variant="destructive" onClick={stopSession} className="gap-2">
              <CameraOff className="w-4 h-4" /> {t("pose.stop")}
            </Button>
          )}

          {isRunning && (
            <>
              <Button variant="outline" size="icon" onClick={resetReps} title={t("pose.resetReps")}>
                <RotateCcw className="w-4 h-4" />
              </Button>
              <Button variant="outline" onClick={saveSession} disabled={isSaving || reps === 0} className="gap-2">
                {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                {t("pose.save")}
              </Button>
            </>
          )}
        </div>

        {/* Stats */}
        {isRunning && (
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2 px-4 py-2 rounded-xl bg-primary/10 border border-primary/20">
              <Dumbbell className="w-4 h-4 text-primary" />
              <span className="text-2xl font-bold tabular-nums">{reps}</span>
              <span className="text-sm text-muted-foreground">{t("pose.reps")}</span>
            </div>
            {angle !== null && (
              <div className="flex items-center gap-2 px-4 py-2 rounded-xl bg-yellow-500/10 border border-yellow-500/20">
                <span className="text-xs text-muted-foreground">{t("pose.jointAngle")}</span>
                <span className="text-xl font-bold text-yellow-400 tabular-nums">{angle}°</span>
              </div>
            )}
            {feedback && (
              <Badge variant="secondary" className="text-xs px-3 py-1.5">{t(feedback)}</Badge>
            )}
          </div>
        )}

        {/* Webcam + canvas overlay */}
        <div className="relative rounded-xl overflow-hidden bg-black aspect-video w-full max-w-xl mx-auto">
          <video ref={videoRef} className="w-full h-full object-cover" playsInline muted />
          <canvas ref={canvasRef} className="absolute inset-0 w-full h-full" />
          {!isRunning && !isLoading && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 text-muted-foreground">
              <Camera className="w-12 h-12 opacity-20" />
              <p className="text-sm">{t("pose.selectPrompt")}</p>
            </div>
          )}
          {isLoading && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-black/60">
              <Loader2 className="w-8 h-8 animate-spin text-primary" />
              <p className="text-sm text-white">{t("pose.loadingAI")}</p>
            </div>
          )}
        </div>

        <p className="text-xs text-muted-foreground text-center italic">
          {t("pose.tip")}: {t(config.cues.tipKey)}
        </p>
      </CardContent>
    </Card>
  );
}
