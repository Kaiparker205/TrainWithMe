"use client";

import { useEffect, useRef, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { useMutation } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Loader2, CheckCircle2, XCircle, ScanLine, ArrowRight } from "lucide-react";

async function apiFetch<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, { headers: { "Content-Type": "application/json" }, ...options });
  if (!res.ok) { const e = await res.json().catch(() => ({ error: res.statusText })); throw new Error(e.error ?? res.statusText); }
  return res.json();
}

type Step = "locating" | "submitting" | "success" | "error";

export default function ZoneJoinPage() {
  const { t } = useTranslation();
  const params = useParams<{ code: string }>();
  const code = decodeURIComponent(params.code);

  const [step, setStep] = useState<Step>("locating");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [zone, setZone] = useState<{ zoneId: string; zoneName: string } | null>(null);
  const attempted = useRef(false);

  const scanMutation = useMutation({
    mutationFn: (data: { qrCode: string; latitude: number; longitude: number }) =>
      apiFetch<{ zoneId: string; zoneName: string }>(`/api/zones/scan`, { method: "POST", body: JSON.stringify(data) }),
    onSuccess: (data) => {
      setZone(data);
      setStep("success");
    },
    onError: (err: Error) => {
      setErrorMessage(err.message);
      setStep("error");
    },
  });

  const attemptJoin = () => {
    setStep("locating");
    setErrorMessage(null);

    if (!navigator.geolocation) {
      setErrorMessage(t("zones.geoUnsupported", "Your browser does not support geolocation"));
      setStep("error");
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setStep("submitting");
        scanMutation.mutate({ qrCode: code, latitude: pos.coords.latitude, longitude: pos.coords.longitude });
      },
      () => {
        setErrorMessage(t("zones.geoDenied", "Location access is required to verify you are at the zone"));
        setStep("error");
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  useEffect(() => {
    if (attempted.current) return;
    attempted.current = true;
    attemptJoin();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [code]);

  return (
    <div className="flex min-h-[70vh] items-center justify-center p-4">
      <Card className="w-full max-w-md bg-card border-border">
        <CardHeader>
          <CardTitle className="font-heading text-lg flex items-center gap-2">
            <ScanLine className="w-5 h-5 text-primary" />
            {t("zones.joinTitle", "Joining Zone")}
          </CardTitle>
        </CardHeader>
        <CardContent>
          {(step === "locating" || step === "submitting") && (
            <div className="flex flex-col items-center gap-3 py-8 text-center">
              <Loader2 className="w-8 h-8 animate-spin text-primary" />
              <p className="text-sm text-muted-foreground">
                {step === "locating"
                  ? t("zones.verifyingLocation", "Verifying your location…")
                  : t("zones.registering", "Registering participation…")}
              </p>
            </div>
          )}

          {step === "success" && (
            <div className="flex flex-col items-center gap-3 py-8 text-center">
              <CheckCircle2 className="w-10 h-10 text-green-500" />
              <p className="font-medium">
                {t("zones.scanSuccess", "You're in! Waiting for the zone creator to confirm your presence.")}
              </p>
              {zone && (
                <Button asChild className="mt-2">
                  <Link href={`/zones/${zone.zoneId}`}>
                    {t("zones.viewZone", "View Zone")}
                    <ArrowRight className="w-4 h-4 ml-2" />
                  </Link>
                </Button>
              )}
            </div>
          )}

          {step === "error" && (
            <div className="flex flex-col items-center gap-3 py-8 text-center">
              <XCircle className="w-10 h-10 text-destructive" />
              <p className="font-medium text-destructive">{errorMessage}</p>
              <Button variant="outline" onClick={attemptJoin} className="mt-2">
                {t("zones.retry", "Try Again")}
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
