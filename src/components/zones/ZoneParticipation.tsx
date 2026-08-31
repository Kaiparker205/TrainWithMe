"use client";

import { useEffect, useRef, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import QRCode from "react-qr-code";
import jsQR from "jsqr";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { QrCode, ScanLine, Check, X, Loader2, Zap, Users } from "lucide-react";
import { toast } from "sonner";

// ─── Types ────────────────────────────────────────────────────────────────────

interface Participant {
  id: string;
  userId: string;
  status: "PENDING" | "CONFIRMED" | "REJECTED";
  scannedAt: string;
  confirmedAt: string | null;
  xpAwarded: boolean;
  name: string | null;
  avatarUrl: string | null;
  level: number;
}

interface ZoneParticipationProps {
  zoneId: string;
  zoneName: string;
  qrCode: string | null;
  isCreator: boolean;
  isEnded: boolean;
  currentUserId?: string;
}

// ─── API helper ───────────────────────────────────────────────────────────────

async function apiFetch<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, { headers: { "Content-Type": "application/json" }, ...options });
  if (!res.ok) { const e = await res.json().catch(() => ({ error: res.statusText })); throw new Error(e.error ?? res.statusText); }
  return res.json();
}

// ─── Component ────────────────────────────────────────────────────────────────

export function ZoneParticipation({ zoneId, zoneName, qrCode, isCreator, isEnded, currentUserId }: ZoneParticipationProps) {
  const { t } = useTranslation();
  const qc = useQueryClient();

  const [showQr, setShowQr] = useState(false);
  const [showScanner, setShowScanner] = useState(false);
  const [manualCode, setManualCode] = useState("");
  const [cameraState, setCameraState] = useState<"idle" | "active" | "denied">("idle");
  const [locating, setLocating] = useState(false);
  const [origin, setOrigin] = useState("");

  useEffect(() => { setOrigin(window.location.origin); }, []);

  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const intervalRef = useRef<number | null>(null);

  const { data: participants, isLoading } = useQuery<Participant[]>({
    queryKey: ["zone-participants", zoneId],
    queryFn: () => apiFetch(`/api/zones/${zoneId}/participants`),
    enabled: !!zoneId,
  });

  const scanMutation = useMutation({
    mutationFn: (data: { qrCode: string; latitude: number; longitude: number }) =>
      apiFetch(`/api/zones/scan`, { method: "POST", body: JSON.stringify(data) }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["zone-participants", zoneId] });
      setShowScanner(false);
      toast.success(t("zones.scanSuccess", "You're in! Waiting for the zone creator to confirm your presence."));
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const confirmMutation = useMutation({
    mutationFn: (data: { participantId: string; status: "CONFIRMED" | "REJECTED" }) =>
      apiFetch(`/api/zones/${zoneId}/participants`, { method: "PATCH", body: JSON.stringify(data) }),
    onSuccess: (_, vars) => {
      qc.invalidateQueries({ queryKey: ["zone-participants", zoneId] });
      toast.success(
        vars.status === "CONFIRMED"
          ? t("zones.participantConfirmed", "Participant confirmed")
          : t("zones.participantRejected", "Participant rejected")
      );
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const myParticipation = currentUserId ? participants?.find((p) => p.userId === currentUserId) : undefined;

  // ── Scan handling ──

  // Accepts either a bare zone code or a full join URL (e.g. from a QR code
  // scanned with the phone's native camera app, which opens /zones/join/[code]).
  const extractCode = (raw: string) => {
    const trimmed = raw.trim();
    const match = trimmed.match(/\/zones\/join\/([^/?#]+)/);
    return match ? decodeURIComponent(match[1]) : trimmed;
  };

  const handleCode = (rawCode: string) => {
    const trimmed = extractCode(rawCode);
    if (!trimmed) return;
    setLocating(true);
    if (!navigator.geolocation) {
      setLocating(false);
      toast.error(t("zones.geoUnsupported", "Your browser does not support geolocation"));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocating(false);
        scanMutation.mutate({ qrCode: trimmed, latitude: pos.coords.latitude, longitude: pos.coords.longitude });
      },
      () => {
        setLocating(false);
        toast.error(t("zones.geoDenied", "Location access is required to verify you are at the zone"));
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const stopCamera = () => {
    if (intervalRef.current != null) { window.clearInterval(intervalRef.current); intervalRef.current = null; }
    streamRef.current?.getTracks().forEach((tr) => tr.stop());
    streamRef.current = null;
    setCameraState("idle");
  };

  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      setCameraState("active");

      const BarcodeDetectorCtor = (window as unknown as { BarcodeDetector?: new (opts: { formats: string[] }) => { detect: (src: HTMLVideoElement) => Promise<{ rawValue: string }[]> } }).BarcodeDetector;
      const detector = BarcodeDetectorCtor ? new BarcodeDetectorCtor({ formats: ["qr_code"] }) : null;

      // Off-screen canvas used only when we have to fall back to jsQR (Safari/iOS,
      // Firefox, and other browsers that don't ship the native BarcodeDetector API).
      if (!canvasRef.current) canvasRef.current = document.createElement("canvas");
      const canvas = canvasRef.current;
      const ctx = canvas.getContext("2d", { willReadFrequently: true });

      intervalRef.current = window.setInterval(async () => {
        const video = videoRef.current;
        if (!video || video.readyState < 2) return;
        try {
          if (detector) {
            const codes = await detector.detect(video);
            if (codes.length > 0 && codes[0].rawValue) {
              stopCamera();
              handleCode(codes[0].rawValue);
            }
            return;
          }
          if (!ctx) return;
          canvas.width = video.videoWidth;
          canvas.height = video.videoHeight;
          ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
          const frame = ctx.getImageData(0, 0, canvas.width, canvas.height);
          const result = jsQR(frame.data, frame.width, frame.height, { inversionAttempts: "dontInvert" });
          if (result?.data) {
            stopCamera();
            handleCode(result.data);
          }
        } catch {
          // detection errors are transient; keep polling
        }
      }, 350);
    } catch {
      setCameraState("denied");
    }
  };

  useEffect(() => {
    if (showScanner) {
      startCamera();
    } else {
      stopCamera();
      setManualCode("");
    }
    return stopCamera;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showScanner]);

  const scanBusy = locating || scanMutation.isPending;

  const statusBadge = (p: Participant) => {
    switch (p.status) {
      case "CONFIRMED":
        return <Badge className="bg-green-500/15 text-green-600 border-green-500/30" variant="outline">{t("zones.statusConfirmed", "Confirmed")}</Badge>;
      case "REJECTED":
        return <Badge variant="destructive" className="opacity-80">{t("zones.statusRejected", "Rejected")}</Badge>;
      default:
        return <Badge variant="secondary">{t("zones.statusPending", "Pending")}</Badge>;
    }
  };

  return (
    <Card className="bg-card border-border">
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle className="font-heading text-lg flex items-center gap-2">
          <ScanLine className="w-5 h-5 text-primary" />
          {t("zones.participation", "Participation")}
          <Badge variant="outline" className="ml-1">
            <Users className="w-3 h-3 mr-1" />
            {participants?.length ?? 0}
          </Badge>
        </CardTitle>

        <div className="flex items-center gap-2">
          {isCreator && qrCode && (
            <Dialog open={showQr} onOpenChange={setShowQr}>
              <DialogTrigger asChild>
                <Button variant="outline" size="sm">
                  <QrCode className="w-4 h-4 mr-2" />
                  {t("zones.showQr", "Show QR Code")}
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-[380px]">
                <DialogHeader>
                  <DialogTitle className="font-heading">{zoneName}</DialogTitle>
                </DialogHeader>
                <div className="flex flex-col items-center gap-4 py-4">
                  <div className="bg-white p-4 rounded-lg">
                    <QRCode value={origin ? `${origin}/zones/join/${encodeURIComponent(qrCode)}` : qrCode} size={220} />
                  </div>
                  <p className="text-xs text-muted-foreground text-center max-w-[280px]">
                    {t("zones.qrHint", "Let athletes scan this code with their phone's camera at the zone location — it opens the app, logs them in if needed, and registers their participation. You confirm each one, and confirmed participants earn 200 XP when the zone ends.")}
                  </p>
                </div>
              </DialogContent>
            </Dialog>
          )}

          {!isCreator && !isEnded && (
            <Dialog open={showScanner} onOpenChange={setShowScanner}>
              <DialogTrigger asChild>
                <Button size="sm" disabled={myParticipation?.status === "CONFIRMED"}>
                  <ScanLine className="w-4 h-4 mr-2" />
                  {myParticipation
                    ? t("zones.scanned", "Scanned")
                    : t("zones.scanToParticipate", "Scan QR to Participate")}
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-[420px]">
                <DialogHeader>
                  <DialogTitle className="font-heading">{t("zones.scanTitle", "Scan Zone QR Code")}</DialogTitle>
                </DialogHeader>
                <div className="space-y-4 py-2">
                  <div className="relative rounded-lg overflow-hidden bg-black aspect-video">
                    <video ref={videoRef} className="w-full h-full object-cover" muted playsInline />
                    {cameraState === "active" && (
                      <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                        <div className="w-40 h-40 border-2 border-primary rounded-lg animate-pulse" />
                      </div>
                    )}
                    {cameraState === "denied" && (
                      <div className="absolute inset-0 flex items-center justify-center text-center p-4">
                        <p className="text-sm text-white/80">{t("zones.cameraDenied", "Camera unavailable — enter the code manually below.")}</p>
                      </div>
                    )}
                    {scanBusy && (
                      <div className="absolute inset-0 bg-black/60 flex flex-col items-center justify-center gap-2">
                        <Loader2 className="w-6 h-6 animate-spin text-primary" />
                        <p className="text-xs text-white/80">
                          {locating
                            ? t("zones.verifyingLocation", "Verifying your location…")
                            : t("zones.registering", "Registering participation…")}
                        </p>
                      </div>
                    )}
                  </div>

                  <form
                    className="flex gap-2"
                    onSubmit={(e) => { e.preventDefault(); handleCode(manualCode); }}
                  >
                    <Input
                      placeholder={t("zones.enterCode", "Or paste the zone code…")}
                      value={manualCode}
                      onChange={(e) => setManualCode(e.target.value)}
                      disabled={scanBusy}
                    />
                    <Button type="submit" disabled={!manualCode.trim() || scanBusy}>
                      {scanBusy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
                    </Button>
                  </form>

                  <p className="text-xs text-muted-foreground">
                    {t("zones.scanHint", "You must be at the zone location — your position is verified when you scan. The zone creator then confirms your presence, and you earn 200 XP when the zone ends.")}
                  </p>
                </div>
              </DialogContent>
            </Dialog>
          )}
        </div>
      </CardHeader>

      <CardContent>
        {myParticipation && (
          <div className="mb-4 p-3 rounded-lg bg-secondary/40 flex items-center justify-between">
            <span className="text-sm font-medium">{t("zones.yourParticipation", "Your participation")}</span>
            <div className="flex items-center gap-2">
              {statusBadge(myParticipation)}
              {myParticipation.xpAwarded && (
                <Badge className="bg-primary/15 text-primary border-primary/30" variant="outline">
                  <Zap className="w-3 h-3 mr-1" />+200 XP
                </Badge>
              )}
            </div>
          </div>
        )}

        {isLoading ? (
          <div className="flex items-center justify-center py-8">
            <Loader2 className="w-6 h-6 animate-spin text-primary" />
          </div>
        ) : !participants || participants.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            <ScanLine className="w-12 h-12 mx-auto mb-3 opacity-50" />
            <p>{t("zones.noParticipants", "No participants yet.")}</p>
            <p className="text-xs mt-1">{t("zones.noParticipantsHint", "Athletes who scan the zone QR code on site will appear here.")}</p>
          </div>
        ) : (
          <ScrollArea className="max-h-[320px]">
            <div className="space-y-2">
              {participants.map((p) => (
                <div key={p.id} className="flex items-center gap-3 p-3 rounded-lg bg-secondary/30 hover:bg-secondary/50 transition-colors">
                  <Avatar className="h-10 w-10">
                    <AvatarImage src={p.avatarUrl ?? ""} />
                    <AvatarFallback className="bg-primary/10 text-primary">{p.name?.charAt(0) ?? "A"}</AvatarFallback>
                  </Avatar>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium truncate">{p.name ?? t("zones.athlete", "Athlete")}</p>
                    <p className="text-xs text-muted-foreground">
                      {t("zones.scannedAt", "Scanned")} {new Date(p.scannedAt).toLocaleString()}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {p.xpAwarded && (
                      <Badge className="bg-primary/15 text-primary border-primary/30" variant="outline">
                        <Zap className="w-3 h-3 mr-1" />+200
                      </Badge>
                    )}
                    {isCreator && p.status === "PENDING" ? (
                      <>
                        <Button
                          size="sm"
                          className="h-8"
                          disabled={confirmMutation.isPending}
                          onClick={() => confirmMutation.mutate({ participantId: p.id, status: "CONFIRMED" })}
                        >
                          <Check className="w-3.5 h-3.5 mr-1" />
                          {t("zones.confirm", "Confirm")}
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          className="h-8 text-destructive hover:text-destructive"
                          disabled={confirmMutation.isPending}
                          onClick={() => confirmMutation.mutate({ participantId: p.id, status: "REJECTED" })}
                        >
                          <X className="w-3.5 h-3.5" />
                        </Button>
                      </>
                    ) : (
                      statusBadge(p)
                    )}
                  </div>
                </div>
              ))}
            </div>
          </ScrollArea>
        )}
      </CardContent>
    </Card>
  );
}

export default ZoneParticipation;
