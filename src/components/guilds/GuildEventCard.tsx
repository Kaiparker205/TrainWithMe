import { format } from "date-fns";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Calendar, MapPin, Users, Trophy, Loader2, Archive, CheckCircle2, Clock } from "lucide-react";
import { GuildEvent, useJoinEvent, useLeaveEvent, useUserEventParticipation, useEventParticipants, useConfirmParticipant } from "@/hooks/useGuildEvents";
import { useTranslation } from "react-i18next";

const EVENT_XP_REWARD = 500;

interface GuildEventCardProps {
  event: GuildEvent;
  isLeader?: boolean;
}

const eventTypeColors: Record<string, string> = {
  meetup: "bg-blue-500/10 text-blue-500",
  competition: "bg-red-500/10 text-red-500",
  training: "bg-green-500/10 text-green-500",
  workshop: "bg-purple-500/10 text-purple-500",
};

export const GuildEventCard = ({ event, isLeader = false }: GuildEventCardProps) => {
  const { t } = useTranslation();
  const joinEvent = useJoinEvent();
  const leaveEvent = useLeaveEvent();
  const confirmParticipant = useConfirmParticipant();
  const { data: participation } = useUserEventParticipation(event.id);
  const { data: participants } = useEventParticipants(event.id);

  const isJoined = !!participation;
  const isConfirmed = !!participation?.confirmed;
  const participantCount = participants?.length || 0;
  const startDate = event.startTime ?? event.start_date;
  const maxParts  = event.maxParticipants ?? event.max_participants ?? null;
  const isFull = maxParts ? participantCount >= maxParts : false;
  const isPast = startDate ? new Date(startDate) < new Date() : false;

  const handleToggleJoin = () => {
    if (isJoined) {
      leaveEvent.mutate(event.id);
    } else {
      joinEvent.mutate(event.id);
    }
  };

  return (
    <Card className="bg-card border-border card-hover">
      <CardHeader className="pb-2">
        <div className="flex items-start justify-between gap-2">
          <Badge className={eventTypeColors[event.event_type ?? "meetup"] || eventTypeColors.meetup}>
            {t(`guilds.eventType.${event.event_type ?? "meetup"}`)}
          </Badge>
          <Badge variant="outline" className="flex items-center gap-1">
            <Trophy className="w-3 h-3" />
            +{EVENT_XP_REWARD} XP
          </Badge>
        </div>
        <CardTitle className="text-lg font-heading mt-2">{event.title}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {event.description && (
          <p className="text-sm text-muted-foreground line-clamp-2">{event.description}</p>
        )}

        <div className="space-y-2 text-sm">
          <div className="flex items-center gap-2 text-muted-foreground">
            <Calendar className="w-4 h-4" />
            <span>
              {startDate ? format(new Date(startDate), "MMM d, yyyy 'at' h:mm a") : "—"}
            </span>
          </div>

          {event.location && (
            <div className="flex items-center gap-2 text-muted-foreground">
              <MapPin className="w-4 h-4" />
              <span>{event.location}</span>
            </div>
          )}

          <div className="flex items-center gap-2 text-muted-foreground">
            <Users className="w-4 h-4" />
            <span>
              {participantCount}
              {maxParts && ` / ${maxParts}`} {t("guilds.participants")}
            </span>
          </div>
        </div>

        {!isPast && (
          <Button
            onClick={handleToggleJoin}
            disabled={joinEvent.isPending || leaveEvent.isPending || (isFull && !isJoined)}
            variant={isJoined ? "outline" : "default"}
            className="w-full"
          >
            {(joinEvent.isPending || leaveEvent.isPending) ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : isJoined ? (
              t("guilds.leaveEvent")
            ) : isFull ? (
              t("guilds.eventFull")
            ) : (
              t("guilds.joinEventBtn")
            )}
          </Button>
        )}

        {isJoined && (
          isConfirmed ? (
            <div className="flex items-center gap-1.5 text-xs text-green-500 justify-center">
              <CheckCircle2 className="w-3.5 h-3.5" />
              {t("guilds.xpEarned", { xp: EVENT_XP_REWARD })}
            </div>
          ) : (
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground justify-center">
              <Clock className="w-3.5 h-3.5" />
              {t("guilds.xpPendingConfirm")}
            </div>
          )
        )}

        {isLeader && participantCount > 0 && (
          <div className="border-t border-border pt-3 space-y-2">
            <p className="text-xs font-medium text-muted-foreground">{t("guilds.confirmParticipantsTitle")}</p>
            {participants?.map((p: any) => (
              <div key={p.id} className="flex items-center justify-between gap-2 text-sm">
                <span className="truncate">{p.user?.profile?.name ?? p.user?.email ?? "—"}</span>
                {p.confirmed ? (
                  <Badge variant="secondary" className="gap-1 shrink-0">
                    <CheckCircle2 className="w-3 h-3 text-green-500" />
                    {t("guilds.confirmedBadge")}
                  </Badge>
                ) : (
                  <Button
                    size="sm"
                    variant="outline"
                    className="h-7 px-2 text-xs shrink-0"
                    disabled={confirmParticipant.isPending}
                    onClick={() => confirmParticipant.mutate({ eventId: event.id, userId: p.userId })}
                  >
                    {t("guilds.confirmBtn")}
                  </Button>
                )}
              </div>
            ))}
          </div>
        )}

        {isPast && !isLeader && (
          <Badge variant="secondary" className="w-full justify-center gap-1.5">
            <Archive className="w-3 h-3" />
            {t("guilds.eventArchived")}
          </Badge>
        )}
      </CardContent>
    </Card>
  );
};
