"use client";

import { useState, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Dumbbell, Eye, EyeOff, Loader2, CheckCircle2, Lock } from "lucide-react";
import { useTranslation } from "react-i18next";

function ResetPasswordForm() {
  const { t } = useTranslation();
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get("token") ?? "";

  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [show, setShow] = useState(false);
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (password.length < 6) { setError(t("auth.passwordMin", "Password must be at least 6 characters")); return; }
    if (password !== confirm) { setError(t("auth.passwordsMatch", "Passwords do not match")); return; }
    if (!token) { setError(t("auth.invalidToken", "Invalid reset link")); return; }

    setLoading(true);
    const res = await fetch("/api/auth/reset-password", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token, password }),
    });
    const data = await res.json();
    setLoading(false);

    if (!res.ok || data.error) {
      setError(data.error ?? t("auth.unexpectedError", "Something went wrong"));
    } else {
      setDone(true);
      setTimeout(() => router.push("/auth"), 3000);
    }
  };

  return (
    <div className="min-h-screen bg-background flex items-center justify-center px-4">
      <div className="w-full max-w-md space-y-6">
        <div className="flex items-center justify-center gap-2 mb-4">
          <div className="bg-primary p-2 rounded-lg">
            <Dumbbell className="w-6 h-6 text-primary-foreground" />
          </div>
          <h1 className="text-2xl font-black">Train<span className="text-primary">With</span>Me</h1>
        </div>

        <Card className="bg-card border-border">
          <CardHeader>
            <CardTitle>{t("auth.resetPassword", "Reset Password")}</CardTitle>
            <CardDescription>{t("auth.resetPasswordDesc", "Enter your new password below.")}</CardDescription>
          </CardHeader>
          <CardContent>
            {done ? (
              <div className="flex flex-col items-center gap-3 py-4 text-center">
                <CheckCircle2 className="w-12 h-12 text-green-500" />
                <p className="font-medium">{t("auth.passwordResetDone", "Password updated!")}</p>
                <p className="text-sm text-muted-foreground">{t("auth.redirectingToLogin", "Redirecting to login…")}</p>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                {!token && (
                  <p className="text-sm text-destructive">{t("auth.invalidToken", "Invalid or missing reset link.")}</p>
                )}
                <div className="space-y-2">
                  <Label htmlFor="password">{t("auth.newPassword", "New Password")}</Label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                    <Input
                      id="password"
                      type={show ? "text" : "password"}
                      placeholder="••••••••"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="pl-9 pr-10"
                      required
                    />
                    <button type="button" onClick={() => setShow(!show)} className="absolute right-3 top-2.5 text-muted-foreground">
                      {show ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="confirm">{t("auth.confirmPassword", "Confirm Password")}</Label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                    <Input
                      id="confirm"
                      type={show ? "text" : "password"}
                      placeholder="••••••••"
                      value={confirm}
                      onChange={(e) => setConfirm(e.target.value)}
                      className="pl-9"
                      required
                    />
                  </div>
                </div>
                {error && <p className="text-sm text-destructive">{error}</p>}
                <Button type="submit" className="w-full" disabled={loading || !token}>
                  {loading && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                  {t("auth.setNewPassword", "Set New Password")}
                </Button>
              </form>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense>
      <ResetPasswordForm />
    </Suspense>
  );
}
