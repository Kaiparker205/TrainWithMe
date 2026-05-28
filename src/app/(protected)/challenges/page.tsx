"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import WeeklyChallengeCard from "@/components/challenges/WeeklyChallengeCard";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Trophy, Flame, Target, Calendar, Crown } from "lucide-react";
import { toast } from "sonner";
import { useTranslation } from "react-i18next";
import { ProGate } from "@/components/subscription/ProGate";
import { AIPersonalizedChallenges } from "@/components/challenges/AIPersonalizedChallenges";

import { 
  useWeeklyChallenges, 
  useChallengeLeaderboard as useChallengeLeaderboardHook,
  useJoinChallenge as useJoinChallengeHook,
  WeeklyChallenge,
} from "@/hooks/useWeeklyChallenges";

// ─── Types ────────────────────────────────────────────────────────────────────

interface UserGuild {
  guild_id: string;
  guilds?: { id: string; name: string } | null;
}

// ─── API helpers ──────────────────────────────────────────────────────────────

async function apiFetch<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    headers: { "Content-Type": "application/json" },
    ...options,
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: res.statusText }));
    throw new Error(err.error ?? res.statusText);
  }
  return res.json() as Promise<T>;
}

// ─── Hooks ────────────────────────────────────────────────────────────────────

function useUserGuild() {
  return useQuery<UserGuild | null>({
    queryKey: ["user-guild"],
    queryFn: () => apiFetch<UserGuild | null>("/api/guilds/user"),
  });
}

// ─── Sub-component ────────────────────────────────────────────────────────────

const ChallengeWithLeaderboard = ({
  challenge,
  userGuildId,
  onJoin,
  isJoining,
}: {
  challenge: WeeklyChallenge;
  userGuildId?: string;
  onJoin: () => void;
  isJoining: boolean;
}) => {
  const { data: entries } = useChallengeLeaderboardHook(challenge.id);
  return (
    <WeeklyChallengeCard
      challenge={challenge}
      entries={entries}
      userGuildId={userGuildId}
      onJoin={onJoin}
      isJoining={isJoining}
    />
  );
};

// ─── Page ─────────────────────────────────────────────────────────────────────

const WeeklyChallenges = () => {
  const { t } = useTranslation();
  const { data: allChallenges, isLoading } = useWeeklyChallenges();
  const { data: userGuildData } = useUserGuild();
  const joinChallenge = useJoinChallengeHook();

  const challenges = allChallenges?.filter(c => c.is_active);
  const userGuildId = userGuildData?.guilds?.id;

  const handleJoinChallenge = async (challengeId: string) => {
    if (!userGuildId) {
      toast.error(t("challenges.needGuild"));
      return;
    }
    try {
      await joinChallenge.mutateAsync({ challengeId, guildId: userGuildId });
      toast.success(t("challenges.joinedSuccess"));
    } catch {
      toast.error(t("challenges.joinFailed"));
    }
  };

  return (
      <div className="space-y-8">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-heading font-bold flex items-center gap-3">
              <Trophy className="w-8 h-8 text-primary" />
              {t("challenges.title")}
            </h1>
            <p className="text-muted-foreground mt-1">
              {t("challenges.subtitle")}
            </p>
          </div>
        </div>

        <AIPersonalizedChallenges userHistory={{}} />

        {/* Stats overview */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card className="bg-gradient-to-br from-primary/10 to-card border-border">
            <CardContent className="pt-6">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-primary/20 rounded-xl flex items-center justify-center">
                  <Trophy className="w-6 h-6 text-primary" />
                </div>
                <div>
                  <p className="text-2xl font-bold">{challenges?.length ?? 0}</p>
                  <p className="text-sm text-muted-foreground">{t("challenges.activeChallenges")}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-accent/10 to-card border-border">
            <CardContent className="pt-6">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-accent/20 rounded-xl flex items-center justify-center">
                  <Flame className="w-6 h-6 text-accent-foreground" />
                </div>
                <div>
                  <p className="text-2xl font-bold">
                    {challenges?.reduce((acc, c) => acc + c.xp_reward, 0) ?? 0}
                  </p>
                  <p className="text-sm text-muted-foreground">{t("challenges.totalXpAvailable")}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-secondary/50 to-card border-border">
            <CardContent className="pt-6">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-secondary rounded-xl flex items-center justify-center">
                  <Target className="w-6 h-6 text-foreground" />
                </div>
                <div>
                  <p className="text-2xl font-bold">{userGuildData ? "1" : "0"}</p>
                  <p className="text-sm text-muted-foreground">{t("challenges.yourGuild")}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Tabs */}
        <Tabs defaultValue="active" className="w-full">
          <TabsList className="bg-secondary">
            <TabsTrigger value="active">
              <Flame className="w-4 h-4 mr-2" />
              {t("challenges.activeTab")}
            </TabsTrigger>
            <TabsTrigger value="upcoming">
              <Calendar className="w-4 h-4 mr-2" />
              {t("challenges.upcomingTab")}
              <Crown className="w-3 h-3 ml-1 text-yellow-500" />
            </TabsTrigger>
          </TabsList>

          <TabsContent value="active" className="mt-6">
            <ProGate
              featureName="Exclusive Challenges"
              description="Join weekly guild challenges, compete for XP rewards, and climb the leaderboard. Pro Athletes get full access to all challenges."
            >
              {isLoading ? (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  {[1, 2].map((i) => (
                    <Card key={i} className="bg-card border-border animate-pulse">
                      <CardContent className="space-y-4 pt-6">
                        <div className="h-6 bg-muted rounded w-3/4" />
                        <div className="h-4 bg-muted rounded w-full" />
                        <div className="h-4 bg-muted rounded w-2/3" />
                      </CardContent>
                    </Card>
                  ))}
                </div>
              ) : challenges && challenges.length > 0 ? (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  {challenges.map((challenge) => (
                    <ChallengeWithLeaderboard
                      key={challenge.id}
                      challenge={challenge}
                      userGuildId={userGuildId}
                      onJoin={() => handleJoinChallenge(challenge.id)}
                      isJoining={joinChallenge.isPending}
                    />
                  ))}
                </div>
              ) : (
                <Card className="bg-card border-border">
                  <CardContent className="py-12 text-center text-muted-foreground">
                    <Trophy className="w-12 h-12 mx-auto mb-3 opacity-50" />
                    <p>{t("challenges.noActive")}</p>
                  </CardContent>
                </Card>
              )}
            </ProGate>
          </TabsContent>

          <TabsContent value="upcoming" className="mt-6">
            <Card className="bg-card border-border">
              <CardContent className="py-12 text-center text-muted-foreground">
                <Calendar className="w-12 h-12 mx-auto mb-3 opacity-50" />
                <p>{t("challenges.upcomingDesc")}</p>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
  );
};

export default WeeklyChallenges;
