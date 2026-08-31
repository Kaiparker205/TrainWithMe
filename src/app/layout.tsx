import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as SonnerToaster } from "sonner";
import { NextAuthProvider } from "@/components/providers/NextAuthProvider";
import { QueryProvider } from "@/components/providers/QueryProvider";
import Footer from "@/components/Footer";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "TrainWithMe - Professional Fitness Tracking & Coaching",
  description: "Push your limits, track your progress, and join the most dedicated community of athletes worldwide.",
};

import { I18nProvider } from "@/components/providers/I18nProvider";
import { CurrencyProvider } from "@/contexts/CurrencyContext";

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <body className="min-h-full flex flex-col" suppressHydrationWarning>
        <NextAuthProvider>
          <QueryProvider>
            <CurrencyProvider>
              <I18nProvider>
                {children}
                <Footer />
              </I18nProvider>
            </CurrencyProvider>
          </QueryProvider>
        </NextAuthProvider>
        <Toaster />
        <SonnerToaster position="bottom-right" richColors />
      </body>
    </html>
  );
}
