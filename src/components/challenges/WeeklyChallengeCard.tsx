import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Trophy, Clock, Users, Zap, Target } from "lucide-react";
import { format, differenceInDays, differenceInHours } from "date-fns";
import { WeeklyChallenge, GuildChallengeEntry } from "@/hooks/useWeeklyChallenges";
import { useCodeOptions } from "@/hooks/useCodeOptions";

interface WeeklyChallengeCardProps {
  challenge: WeeklyChallenge;
  entries?: GuildChallengeEntry[];
  userGuildId?: string;
  onJoin?: () => void;
  isJoining?: boolean;
}

const WeeklyChallengeCard = ({
  challenge,
  entries = [],
  userGuildId,
  onJoin,
  isJoining,
}: WeeklyChallengeCardProps) => {
  const { options: challengeTypeOptions } = useCodeOptions("CHALLENGE_TYPE");
  const now = new Date();
  const endDate = new Date(challenge.end_date);
  const startDate = new Date(challenge.start_date);
  const isActive = now >= startDate && now <= endDate;
  const daysLeft = differenceInDays(endDate, now);
  const hoursLeft = differenceInHours(endDate, now) % 24;

  const userGuildEntry = entries.find((e) => e.guild_id === userGuildId);
  const progressPercent = userGuildEntry
    ? Math.min(100, (userGuildEntry.current_progress / challenge.target_value) * 100)
    : 0;

  const getChallengeTypeIcon = (type: string) => {
    switch (type) {
      case "xp_race":
        return <Zap className="w-5 h-5" />;
      case "workout_count":
        return <Target className="w-5 h-5" />;
      default:
        return <Trophy className="w-5 h-5" />;
    }
  };

  const getChallengeTypeLabel = (type: string) =>
    challengeTypeOptions.find((o) => o.value === type)?.label ?? type;

  return (
    <Card className="bg-gradient-to-br from-primary/5 via-card to-accent/5 border-border overflow-hidden">
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-primary/10 rounded-xl flex items-center justify-center text-primary">
              {getChallengeTypeIcon(challenge.challenge_type)}
            </div>
            <div>
              <CardTitle className="font-heading text-lg">{challenge.title}</CardTitle>
              <Badge variant="outline" className="mt-1">
                {getChallengeTypeLabel(challenge.challenge_type)}
              </Badge>
            </div>
          </div>
          <div className="text-right">
            <div className="flex items-center gap-1 text-primary font-bold">
              <Trophy className="w-4 h-4" />
              <span>{challenge.xp_reward} XP</span>
            </div>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <p className="text-sm text-muted-foreground">{challenge.description}</p>

        {/* Time remaining */}
        <div className="flex items-center gap-2 text-sm">
          <Clock className="w-4 h-4 text-muted-foreground" />
          {isActive ? (
            <span className="text-warning">
              {daysLeft > 0 ? `${daysLeft}d ${hoursLeft}h remaining` : `${hoursLeft}h remaining`}
            </span>
          ) : now < startDate ? (
            <span className="text-muted-foreground">
              Starts {format(startDate, "MMM d, yyyy")}
            </span>
          ) : (
            <span className="text-muted-foreground">Challenge ended</span>
          )}
        </div>

        {/* Guild progress */}
        {userGuildEntry && (
          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span>Your Guild's Progress</span>
              <span className="font-mono">
                {(userGuildEntry.current_progress ?? 0).toLocaleString()} / {(challenge.target_value ?? 0).toLocaleString()}
              </span>
            </div>
            <Progress value={progressPercent} className="h-3" />
          </div>
        )}

        {/* Top 3 guilds */}
        {entries.length > 0 && (
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-sm font-medium">
              <Users className="w-4 h-4" />
              <span>Leaderboard</span>
            </div>
            <div className="space-y-1">
              {entries.slice(0, 3).map((entry, index) => (
                <div
                  key={entry.id}
                  className={`flex items-center justify-between py-2 px-3 rounded-lg ${
                    index === 0
                      ? "bg-yellow-500/10"
                      : index === 1
                      ? "bg-gray-300/10"
                      : index === 2
                      ? "bg-orange-500/10"
                      : "bg-secondary/50"
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-lg w-6">
                      {index === 0 ? "🥇" : index === 1 ? "🥈" : "🥉"}
                    </span>
                    <span className="font-medium">{entry.guilds?.name || "Unknown Guild"}</span>
                  </div>
                  <span className="font-mono text-sm">
                    {(entry.current_progress ?? 0).toLocaleString()}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Join button */}
        {isActive && userGuildId && !userGuildEntry && (
          <Button onClick={onJoin} className="w-full" disabled={isJoining}>
            {isJoining ? "Joining..." : "Join Challenge with Your Guild"}
          </Button>
        )}

        {!userGuildId && isActive && (
          <p className="text-sm text-center text-muted-foreground">
            Join a guild to participate in weekly challenges!
          </p>
        )}
      </CardContent>
    </Card>
  );
};

export default WeeklyChallengeCard;
