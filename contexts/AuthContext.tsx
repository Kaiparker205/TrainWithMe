"use client";

import { useSession, signIn, signOut } from "next-auth/react";
import { createContext, useContext, ReactNode } from "react";

interface AuthContextType {
  user: any;
  loading: boolean;
  signOut: () => Promise<void>;
  signIn: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const { data: session, status } = useSession();

  const value = {
    user: session?.user ?? null,
    loading: status === "loading",
    signOut: async () => {
      await signOut();
    },
    signIn: async () => {
      await signIn();
    },
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    // Fallback if not wrapped in AuthProvider but wrapped in SessionProvider
    const { data: session, status } = useSession();
    return {
      user: session?.user ?? null,
      loading: status === "loading",
      signOut,
      signIn,
    };
  }
  return context;
};
