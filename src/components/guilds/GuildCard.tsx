import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Users, Trophy, Shield } from "lucide-react";
import { useJoinGuild, useUserGuild } from "@/hooks/useGuilds";
import { useToast } from "@/hooks/use-toast";
import { useTranslation } from "react-i18next";

interface GuildCardProps {
  guild: {
    id: string;
    name: string;
    description: string | null;
    logoUrl: string | null;
    xp: number;
    _count?: {
      members: number;
    };
  };
}

export const GuildCard = ({ guild }: GuildCardProps) => {
  const { t } = useTranslation();
  const { data: userGuild } = useUserGuild();
  const joinGuild = useJoinGuild();
  const { toast } = useToast();
  
  const isInGuild = userGuild?.guild_id === guild.id;
  const hasGuild = !!userGuild;

  const handleJoin = () => {
    joinGuild.mutate(guild.id, {
      onSuccess: () => {
        toast({
          title: t("guilds.welcomeTitle"),
          description: t("guilds.joinedDesc", { name: guild.name }),
        });
      },
    });
  };

  return (
    <Card className="bg-card border-border card-hover">
      <CardHeader className="pb-2">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-lg bg-primary/20 flex items-center justify-center">
            <Shield className="w-6 h-6 text-primary" />
          </div>
          <div>
            <CardTitle className="text-lg font-heading">{guild.name}</CardTitle>
            <div className="flex items-center gap-3 text-sm text-muted-foreground">
              <span className="flex items-center gap-1">
                <Users className="w-3 h-3" />
                {guild._count?.members ?? 0}
              </span>
              <span className="flex items-center gap-1">
                <Trophy className="w-3 h-3" />
                {(guild.xp || 0).toLocaleString()} XP
              </span>
            </div>
          </div>
        </div>
      </CardHeader>
      
      <CardContent className="space-y-3">
        {guild.description && (
          <p className="text-sm text-muted-foreground line-clamp-2">
            {guild.description}
          </p>
        )}
        
        {isInGuild ? (
          <Button variant="secondary" className="w-full" disabled>
            {t("guilds.yourGuild")}
          </Button>
        ) : (
          <Button 
            className="w-full" 
            onClick={handleJoin}
            disabled={hasGuild || joinGuild.isPending}
          >
            {hasGuild ? t("guilds.leaveFirst") : t("guilds.joinGuild")}
          </Button>
        )}
      </CardContent>
    </Card>
  );
};
