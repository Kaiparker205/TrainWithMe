"use client";

import { useRef, useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Image, Video, Send, X, Loader2 } from "lucide-react";
import { useCreatePost } from "@/hooks/usePosts";
import { useToast } from "@/hooks/use-toast";
import { useTranslation } from "react-i18next";

interface CreatePostFormProps {
  zoneId?: string;
  guildId?: string;
}

export const CreatePostForm = ({ zoneId, guildId }: CreatePostFormProps) => {
  const [content, setContent]         = useState("");
  const [mediaUrls, setMediaUrls]     = useState<string[]>([]);
  const [uploading, setUploading]     = useState(false);
  const imageInputRef                 = useRef<HTMLInputElement>(null);
  const videoInputRef                 = useRef<HTMLInputElement>(null);
  const createPost                    = useCreatePost();
  const { toast }                     = useToast();
  const { t }                         = useTranslation();

  const handleUpload = async (file: File) => {
    setUploading(true);
    try {
      const form = new FormData();
      form.append("file", file);
      const res = await fetch("/api/upload", { method: "POST", body: form });
      if (!res.ok) throw new Error("Upload failed");
      const { url } = await res.json();
      setMediaUrls((prev) => [...prev, url]);
    } catch {
      toast({ title: t("post.uploadFailed"), variant: "destructive" });
    } finally {
      setUploading(false);
    }
  };

  const removeMedia = (url: string) => setMediaUrls((prev) => prev.filter((u) => u !== url));

  const handleSubmit = () => {
    if (!content.trim() && mediaUrls.length === 0) return;
    createPost.mutate(
      { content, zone_id: zoneId, guild_id: guildId, mediaUrls },
      {
        onSuccess: () => {
          setContent("");
          setMediaUrls([]);
          toast({ title: t("post.created"), description: t("post.xpEarned") });
        },
      }
    );
  };

  const imageExts  = ["jpg", "jpeg", "jfif", "png", "webp", "gif"];
  const isImage    = (url: string) => imageExts.includes(url.split(".").pop()?.toLowerCase() ?? "");

  return (
    <Card className="bg-card border-border">
      <CardContent className="pt-4 space-y-3">
        <Textarea
          value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder={t("post.placeholder")}
          className="min-h-[80px] resize-none"
        />

        {/* Media previews */}
        {mediaUrls.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {mediaUrls.map((url) => (
              <div key={url} className="relative">
                {isImage(url) ? (
                  <img src={url} alt="preview" className="h-24 w-24 object-cover rounded-lg" />
                ) : (
                  <video src={url} className="h-24 w-24 object-cover rounded-lg" />
                )}
                <button
                  onClick={() => removeMedia(url)}
                  className="absolute -top-1.5 -right-1.5 bg-destructive text-white rounded-full w-5 h-5 flex items-center justify-center"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            ))}
          </div>
        )}

        <div className="flex items-center justify-between">
          <div className="flex gap-1">
            {/* Hidden file inputs */}
            <input
              ref={imageInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif"
              className="hidden"
              onChange={(e) => { const f = e.target.files?.[0]; if (f) handleUpload(f); e.target.value = ""; }}
            />
            <input
              ref={videoInputRef}
              type="file"
              accept="video/mp4,video/webm,video/quicktime"
              className="hidden"
              onChange={(e) => { const f = e.target.files?.[0]; if (f) handleUpload(f); e.target.value = ""; }}
            />
            <Button
              variant="ghost" size="sm"
              onClick={() => imageInputRef.current?.click()}
              disabled={uploading}
            >
              {uploading ? <Loader2 className="w-4 h-4 mr-1 animate-spin" /> : <Image className="w-4 h-4 mr-1" />}
              {t("post.photo")}
            </Button>
            <Button
              variant="ghost" size="sm"
              onClick={() => videoInputRef.current?.click()}
              disabled={uploading}
            >
              <Video className="w-4 h-4 mr-1" />{t("post.video")}
            </Button>
          </div>

          <Button
            onClick={handleSubmit}
            disabled={(!content.trim() && mediaUrls.length === 0) || createPost.isPending || uploading}
          >
            {createPost.isPending ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Send className="w-4 h-4 mr-2" />}
            {t("post.submit")}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
};
