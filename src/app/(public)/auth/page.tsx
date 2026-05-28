"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { Eye, EyeOff, Loader2, ArrowRight, Dumbbell, MapPin, User, Lock, Mail, Phone, CheckCircle2 } from "lucide-react";
import { registerUser } from "@/actions/auth";
import Image from "next/image";
import { useTranslation } from "react-i18next";
import LanguageSwitcher from "@/components/LanguageSwitcher";

const loginSchema = z.object({
  email: z.string().email("auth.invalidEmail"),
  password: z.string().min(1, "auth.passwordRequired"),
});

const registerSchema = loginSchema.extend({
  password: z.string().min(6, "auth.passwordMin"),
  confirmPassword: z.string().min(6, "auth.passwordMin"),
  confirmEmail: z.string().email("auth.invalidEmail"),
  fullName: z.string().trim().min(3, "auth.nameRequired"),
  location: z.string().trim().min(2, "auth.locationRequired"),
  phoneNumber: z.string().optional(),
  termsAccepted: z.boolean().refine((val) => val === true, "auth.termsRequired"),
}).refine((data) => data.password === data.confirmPassword, {
  message: "auth.passwordsMatch",
  path: ["confirmPassword"],
}).refine((data) => data.email === data.confirmEmail, {
  message: "auth.emailsMatch",
  path: ["confirmEmail"],
});

type ErrorsType = {
  email?: string;
  confirmEmail?: string;
  password?: string;
  confirmPassword?: string;
  fullName?: string;
  location?: string;
  phoneNumber?: string;
  termsAccepted?: string;
};

export default function AuthPage() {
  const { t } = useTranslation();
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState("");
  const [confirmEmail, setConfirmEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [location, setLocation] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [termsAccepted, setTermsAccepted] = useState(false);
  // Forgot-password state
  const [forgotOpen, setForgotOpen] = useState(false);
  const [forgotEmail, setForgotEmail] = useState("");
  const [forgotLoading, setForgotLoading] = useState(false);
  const [forgotSent, setForgotSent] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [isAnimating, setIsAnimating] = useState(false);
  const [errors, setErrors] = useState<ErrorsType>({});
  const [isPending, startTransition] = useTransition();
  const router = useRouter();
  const { toast } = useToast();

  const toggleAuthMode = () => {
    setIsAnimating(true);
    setTimeout(() => {
      setIsLogin(!isLogin);
      setErrors({});
      setIsAnimating(false);
    }, 300);
  };

  const validateForm = () => {
    const schema = isLogin ? loginSchema : registerSchema;
    const result = schema.safeParse({ 
      email, 
      confirmEmail, 
      password, 
      confirmPassword, 
      fullName, 
      location,
      phoneNumber,
      termsAccepted
    });

    if (!result.success) {
      const formattedErrors = result.error.format();
      const formatted = formattedErrors as any;
      setErrors({
        email: formatted.email?._errors[0],
        confirmEmail: formatted.confirmEmail?._errors[0],
        password: formatted.password?._errors[0],
        confirmPassword: formatted.confirmPassword?._errors[0],
        fullName: formatted.fullName?._errors[0],
        location: formatted.location?._errors[0],
        phoneNumber: formatted.phoneNumber?._errors[0],
        termsAccepted: formatted.termsAccepted?._errors[0],
      });
      return false;
    }

    setErrors({});
    return true;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm()) return;
    setLoading(true);

    try {
      if (isLogin) {
        const result = await signIn("credentials", {
          redirect: false,
          email,
          password,
        });

        if (result?.error) {
          if (result.error === "CredentialsSignin") {
            throw new Error(t("auth.invalidCreds"));
          } else if (result.error === "Configuration") {
            throw new Error(t("auth.configError"));
          } else {
            throw new Error(result.error);
          }
        }

        toast({
          title: t("auth.welcomeTitle"),
          description: t("auth.loginSuccess"),
        });
        router.push("/dashboard");
      } else {
        const formData = new FormData();
        formData.append("email", email);
        formData.append("password", password);
        formData.append("fullName", fullName);
        formData.append("location", location);
        formData.append("phoneNumber", phoneNumber);
        formData.append("termsAccepted", String(termsAccepted));

        startTransition(async () => {
          const result = await registerUser(formData);
          if (result.error) {
            toast({
              title: t("auth.errorTitle"),
              description: result.error,
              variant: "destructive",
            });
            setLoading(false);
            return;
          }
          toast({
            title: t("auth.accountCreated"),
            description: t("auth.welcomeTrainWithMe"),
          });
          await signIn("credentials", {
            redirect: false,
            email,
            password,
          });
          router.push("/dashboard");
          setLoading(false);
        });
      }
    } catch (error: any) {
      toast({
        title: t("auth.authFailed"),
        description: t(error.message) || t("auth.unexpectedError"),
        variant: "destructive",
      });
      setLoading(false);
    }
  };

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!forgotEmail) return;
    setForgotLoading(true);
    await fetch("/api/auth/forgot-password", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: forgotEmail }),
    });
    setForgotLoading(false);
    setForgotSent(true);
  };

  const clearError = (field: keyof ErrorsType) => {
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: undefined }));
    }
  };

  return (
    <div className="flex min-h-screen bg-background text-foreground selection:bg-primary/30 relative">
      
      {/* Floating Language Switcher */}
      <div className="absolute top-6 right-6 z-50">
        <LanguageSwitcher />
      </div>

      {/* Left Column: Hero Image Container */}
      <div className="hidden lg:flex flex-1 relative bg-black items-end justify-start p-12 overflow-hidden">
        <Image
          src="https://images.unsplash.com/photo-1581009146145-b5ef050c2e1e?q=80&w=1470&auto=format&fit=crop"
          alt="Fitness Training"
          fill
          className="object-cover opacity-60"
          priority
        />
        <div className="absolute inset-0 bg-gradient-to-t from-background/90 via-background/40 to-transparent" />
        
        <div className="relative z-10 max-w-lg">
          <div className="flex items-center gap-3 mb-6">
            <div className="bg-primary p-3 rounded-xl shadow-lg shadow-primary/20">
              <Dumbbell className="w-8 h-8 text-primary-foreground" />
            </div>
            <h1 className="text-4xl font-black tracking-tight text-white">
              Train<span className="text-primary">With</span>Me
            </h1>
          </div>
          <p className="text-xl text-gray-200 font-medium leading-relaxed">
            {t("auth.heroDesc")}
          </p>
          <div className="mt-8 flex gap-4 text-sm font-semibold text-gray-300">
            <span className="flex items-center gap-2 border border-white/20 rounded-full px-4 py-2 backdrop-blur-sm">✓ {t("auth.feature1")}</span>
            <span className="flex items-center gap-2 border border-white/20 rounded-full px-4 py-2 backdrop-blur-sm">✓ {t("auth.feature2")}</span>
          </div>
        </div>
      </div>

      {/* Right Column: Form Container */}
      <div className="flex-1 flex flex-col justify-center px-4 sm:px-12 lg:px-24 xl:px-32 xl:max-w-[50vw]">
        
        {/* Mobile Header (Only visible on small screens) */}
        <div className="lg:hidden flex items-center gap-2 mb-10 justify-center">
          <div className="bg-primary p-2 rounded-lg shadow-sm">
            <Dumbbell className="w-6 h-6 text-primary-foreground" />
          </div>
          <h1 className="text-3xl font-black tracking-tight">
            Train<span className="text-primary">With</span>Me
          </h1>
        </div>

        <div 
          className={`w-full max-w-[420px] mx-auto space-y-8 transition-all duration-300 ease-in-out ${
            isAnimating ? "opacity-0 translate-y-4 scale-95" : "opacity-100 translate-y-0 scale-100"
          }`}
        >
          <div className="space-y-2">
            <h2 className="text-3xl font-bold tracking-tight">
              {isLogin ? t("auth.welcomeBack") : t("auth.createAccount")}
            </h2>
            <p className="text-muted-foreground text-sm">
              {isLogin
                ? t("auth.loginSubtitle")
                : t("auth.registerSubtitle")}
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5" noValidate>
            {!isLogin && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div className="space-y-2">
                  <Label htmlFor="fullName" className={errors.fullName ? "text-destructive" : ""}>{t("auth.fullName")}</Label>
                  <div className="relative">
                    <User className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                    <Input
                      id="fullName"
                      name="fullName"
                      placeholder="John Doe"
                      value={fullName}
                      onChange={(e) => {
                        setFullName(e.target.value);
                        clearError("fullName");
                      }}
                      className={`pl-9 bg-secondary/50 border-input ${errors.fullName ? "border-destructive focus-visible:ring-destructive" : ""}`}
                    />
                  </div>
                  {errors.fullName && <p className="text-xs text-destructive font-medium">{errors.fullName}</p>}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="location" className={errors.location ? "text-destructive" : ""}>{t("auth.location")}</Label>
                  <div className="relative">
                    <MapPin className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                    <Input
                      id="location"
                      name="location"
                      placeholder="New York, NY"
                      value={location}
                      onChange={(e) => {
                        setLocation(e.target.value);
                        clearError("location");
                      }}
                      className={`pl-9 bg-secondary/50 border-input ${errors.location ? "border-destructive focus-visible:ring-destructive" : ""}`}
                    />
                  </div>
                  {errors.location && <p className="text-xs text-destructive font-medium">{errors.location}</p>}
                </div>
              </div>
            )}

            <div className="space-y-2">
              <Label htmlFor="email" className={errors.email ? "text-destructive" : ""}>{t("auth.email")}</Label>
              <div className="relative">
                <Mail className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  id="email"
                  name="email"
                  type="email"
                  placeholder="name@example.com"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    clearError("email");
                  }}
                  className={`pl-9 bg-secondary/50 border-input ${errors.email ? "border-destructive focus-visible:ring-destructive" : ""}`}
                />
              </div>
              {errors.email && <p className="text-xs text-destructive font-medium">{errors.email}</p>}
            </div>

            {!isLogin && (
              <div className="space-y-2">
                <Label htmlFor="confirmEmail" className={errors.confirmEmail ? "text-destructive" : ""}>{t("auth.confirmEmail")}</Label>
                <div className="relative">
                  <Mail className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="confirmEmail"
                    name="confirmEmail"
                    type="email"
                    placeholder="name@example.com"
                    value={confirmEmail}
                    onChange={(e) => {
                      setConfirmEmail(e.target.value);
                      clearError("confirmEmail");
                    }}
                    className={`pl-9 bg-secondary/50 border-input ${errors.confirmEmail ? "border-destructive focus-visible:ring-destructive" : ""}`}
                  />
                </div>
                {errors.confirmEmail && <p className="text-xs text-destructive font-medium">{errors.confirmEmail}</p>}
              </div>
            )}

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label htmlFor="password" className={errors.password ? "text-destructive" : ""}>{t("auth.password")}</Label>
                {isLogin && (
                  <button type="button" onClick={() => { setForgotOpen(true); setForgotSent(false); setForgotEmail(""); }} className="text-xs font-semibold text-primary hover:underline underline-offset-4">
                    {t("auth.forgotPassword")}
                  </button>
                )}
              </div>
              <div className="relative">
                <Lock className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  id="password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    clearError("password");
                  }}
                  className={`pl-9 pr-10 bg-secondary/50 border-input ${errors.password ? "border-destructive focus-visible:ring-destructive" : ""}`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-2.5 text-muted-foreground hover:text-foreground transition-colors"
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
              {errors.password && <p className="text-xs text-destructive font-medium">{errors.password}</p>}
            </div>

            {!isLogin && (
              <div className="space-y-2">
                <Label htmlFor="confirmPassword" className={errors.confirmPassword ? "text-destructive" : ""}>{t("auth.confirmPassword")}</Label>
                <div className="relative">
                  <Lock className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="confirmPassword"
                    name="confirmPassword"
                    type={showConfirmPassword ? "text" : "password"}
                    placeholder="••••••••"
                    value={confirmPassword}
                    onChange={(e) => {
                      setConfirmPassword(e.target.value);
                      clearError("confirmPassword");
                    }}
                    className={`pl-9 pr-10 bg-secondary/50 border-input ${errors.confirmPassword ? "border-destructive focus-visible:ring-destructive" : ""}`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    className="absolute right-3 top-2.5 text-muted-foreground hover:text-foreground transition-colors"
                  >
                    {showConfirmPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
                {errors.confirmPassword && <p className="text-xs text-destructive font-medium">{errors.confirmPassword}</p>}
              </div>
            )}

            {!isLogin && (
              <>
                <div className="space-y-2">
                  <Label htmlFor="phoneNumber" className={errors.phoneNumber ? "text-destructive" : ""}>{t("auth.phoneNumber")}</Label>
                  <div className="relative">
                    <Phone className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                    <Input
                      id="phoneNumber"
                      name="phoneNumber"
                      placeholder="+33 6 00 00 00 00"
                      value={phoneNumber}
                      onChange={(e) => { setPhoneNumber(e.target.value); clearError("phoneNumber"); }}
                      className={`pl-9 bg-secondary/50 border-input ${errors.phoneNumber ? "border-destructive focus-visible:ring-destructive" : ""}`}
                    />
                  </div>
                  <p className="text-[10px] text-muted-foreground">{t("auth.verifyPhoneInProfile", "You can verify your phone number from your profile.")}</p>
                  {errors.phoneNumber && <p className="text-xs text-destructive font-medium">{errors.phoneNumber}</p>}
                </div>

                <div className="flex items-start space-x-2 pt-2">
                  <input
                    type="checkbox"
                    id="terms"
                    checked={termsAccepted}
                    onChange={(e) => {
                      setTermsAccepted(e.target.checked);
                      clearError("termsAccepted");
                    }}
                    className={`mt-1 h-4 w-4 rounded border-gray-300 text-primary focus:ring-primary ${errors.termsAccepted ? "border-destructive" : ""}`}
                  />
                  <div className="grid gap-1.5 leading-none">
                    <label
                      htmlFor="terms"
                      className={`text-xs font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 ${errors.termsAccepted ? "text-destructive" : ""}`}
                    >
                      {t("auth.acceptTerms")} <button type="button" className="text-primary hover:underline">{t("auth.termsAndConditions")}</button>
                    </label>
                    {errors.termsAccepted && <p className="text-xs text-destructive font-medium">{errors.termsAccepted}</p>}
                  </div>
                </div>
              </>
            )}

            <Button
              type="submit"
              className="w-full h-11 text-base font-semibold shadow-md active:scale-[0.98] transition-all"
              disabled={loading || isPending}
            >
              {(loading || isPending) ? (
                <Loader2 className="mr-2 h-5 w-5 animate-spin" />
              ) : (
                <>
                  {isLogin ? t("auth.signIn") : t("auth.createAccount")}
                  <ArrowRight className="ml-2 h-4 w-4" />
                </>
              )}
            </Button>
          </form>

          <div className="relative my-8">
            <div className="absolute inset-0 flex items-center">
              <span className="w-full border-t border-border"></span>
            </div>
            <div className="relative flex justify-center text-xs uppercase">
              <span className="bg-background px-4 text-muted-foreground font-medium tracking-wider">
                {t("auth.orContinueWith")}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <Button type="button" variant="outline" className="h-11 bg-background active:scale-[0.98] transition-all" onClick={() => signIn("google")}>
              <svg className="mr-2 h-4 w-4" viewBox="0 0 24 24">
                <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
                <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
                <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
                <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
              </svg>
              Google
            </Button>
            <Button type="button" variant="outline" className="h-11 bg-background" onClick={() => toast({ title: t("auth.comingSoon")})}>
              <svg className="mr-2 h-4 w-4 fill-current" viewBox="0 0 24 24">
                <path d="M22 12c0-5.52-4.48-10-10-10S2 6.48 2 12c0 4.84 3.44 8.87 8 9.8V15H8v-3h2V9.5C10 7.57 11.57 6 13.5 6H16v3h-2c-.55 0-1 .45-1 1v2h3v3h-3v6.95c5.05-.5 9-4.76 9-9.95z"/>
              </svg>
              Facebook
            </Button>
          </div>

          <p className="text-center text-sm text-muted-foreground mt-8">
            {isLogin ? t("auth.noAccount") : t("auth.hasAccount")}
            <button
              type="button"
              onClick={toggleAuthMode}
              className="font-semibold text-primary hover:underline underline-offset-4 transition-all"
            >
              {isLogin ? t("auth.createOne") : t("auth.signInHere")}
            </button>
          </p>
        </div>
      </div>

      {/* Forgot Password Dialog */}
      <Dialog open={forgotOpen} onOpenChange={setForgotOpen}>
        <DialogContent className="sm:max-w-[400px]">
          <DialogHeader>
            <DialogTitle>{t("auth.forgotPassword", "Forgot Password")}</DialogTitle>
            <DialogDescription>
              {t("auth.forgotPasswordDesc", "Enter your email and we'll send you a reset link.")}
            </DialogDescription>
          </DialogHeader>
          {forgotSent ? (
            <div className="flex flex-col items-center gap-3 py-4 text-center">
              <CheckCircle2 className="w-12 h-12 text-green-500" />
              <p className="font-medium">{t("auth.resetEmailSent", "Check your inbox!")}</p>
              <p className="text-sm text-muted-foreground">
                {t("auth.resetEmailSentDesc", "If an account exists for that email, a reset link has been sent.")}
              </p>
              <Button variant="outline" onClick={() => setForgotOpen(false)} className="w-full mt-2">
                {t("auth.close", "Close")}
              </Button>
            </div>
          ) : (
            <form onSubmit={handleForgotPassword} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="forgot-email">{t("auth.email", "Email")}</Label>
                <div className="relative">
                  <Mail className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="forgot-email"
                    type="email"
                    placeholder="name@example.com"
                    value={forgotEmail}
                    onChange={(e) => setForgotEmail(e.target.value)}
                    className="pl-9"
                    required
                  />
                </div>
              </div>
              <Button type="submit" className="w-full" disabled={forgotLoading}>
                {forgotLoading && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                {t("auth.sendResetLink", "Send Reset Link")}
              </Button>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}