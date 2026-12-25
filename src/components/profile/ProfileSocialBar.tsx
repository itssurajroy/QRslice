import { useEffect, useState } from "react";
import { UserPlus, UserCheck, Mail, Check } from "lucide-react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { subscribeToProfileFn } from "@/lib/social.functions";

interface ProfileSocialBarProps {
  profileId: string;
  username: string;
}

export function ProfileSocialBar({ profileId, username }: ProfileSocialBarProps) {
  const [followerCount, setFollowerCount] = useState<number | null>(null);
  const [isFollowing, setIsFollowing] = useState(false);
  const [followBusy, setFollowBusy] = useState(false);
  const [showSubscribe, setShowSubscribe] = useState(false);
  const [email, setEmail] = useState("");
  const [consent, setConsent] = useState(false);
  const [subBusy, setSubBusy] = useState(false);
  const [subscribed, setSubscribed] = useState(false);

  const subscribeFn = useServerFn(subscribeToProfileFn);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const { data: countData } = await supabase.rpc(
          "get_profile_follower_count" as never,
          {
            p_profile_id: profileId,
          } as never,
        );
        if (!cancelled && typeof countData === "number") {
          setFollowerCount(countData);
        }
        const {
          data: { user },
        } = await supabase.auth.getUser();
        if (user && !cancelled) {
          const { data: row } = await supabase
            .from("follows" as "profiles")
            .select("id" as "*")
            .eq("follower_id" as "id", user.id)
            .eq("profile_id" as "id", profileId)
            .maybeSingle();
          if (!cancelled) setIsFollowing(Boolean(row));
        }
      } catch {
        // Non-blocking: social bar stays quiet if RPC/session is unavailable.
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [profileId]);

  const handleToggleFollow = async () => {
    setFollowBusy(true);
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        toast.info(`Sign in to follow @${username}`);
        return;
      }
      if (isFollowing) {
        const { error } = await supabase
          .from("follows" as "profiles")
          .delete()
          .eq("follower_id" as "id", user.id)
          .eq("profile_id" as "id", profileId);
        if (error) throw error;
        setIsFollowing(false);
        setFollowerCount((c) => (c !== null ? Math.max(0, c - 1) : 0));
      } else {
        const { error } = await supabase
          .from("follows" as "profiles")
          .insert({ follower_id: user.id, profile_id: profileId } as never);
        if (error) {
          if (/own profile/i.test(error.message)) {
            toast.info("You cannot follow your own profile.");
            return;
          }
          throw error;
        }
        setIsFollowing(true);
        setFollowerCount((c) => (c !== null ? c + 1 : 1));
      }
    } catch {
      toast.error("Could not update follow status.");
    } finally {
      setFollowBusy(false);
    }
  };

  const handleSubscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!consent) {
      toast.error("Please confirm email consent first.");
      return;
    }
    setSubBusy(true);
    try {
      const res = await subscribeFn({
        data: { profileId, email: email.trim(), consent: true },
      });
      if (res.ok) {
        setSubscribed(true);
        toast.success(
          res.alreadySubscribed
            ? "You are already subscribed."
            : `Subscribed to @${username} updates.`,
        );
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not subscribe.");
    } finally {
      setSubBusy(false);
    }
  };

  return (
    <div className="mt-2.5 flex flex-col items-center gap-2">
      <div className="flex items-center justify-center gap-2">
        <button
          type="button"
          onClick={handleToggleFollow}
          disabled={followBusy}
          className={`min-h-[40px] inline-flex items-center gap-1.5 rounded-full px-4 text-xs font-bold border transition ${
            isFollowing
              ? "bg-page-card text-page-fg border-page-fg/20"
              : "bg-page-btn text-white border-transparent shadow-xs hover:opacity-95"
          }`}
        >
          {isFollowing ? (
            <>
              <UserCheck className="h-3.5 w-3.5" aria-hidden="true" />
              Following
            </>
          ) : (
            <>
              <UserPlus className="h-3.5 w-3.5" aria-hidden="true" />
              Follow
            </>
          )}
          {followerCount !== null && followerCount > 0 && (
            <span className="ml-0.5 opacity-90">({followerCount.toLocaleString("en-IN")})</span>
          )}
        </button>

        <button
          type="button"
          onClick={() => setShowSubscribe((v) => !v)}
          className="min-h-[40px] inline-flex items-center gap-1.5 rounded-full border border-page-fg/20 bg-page-card px-4 text-xs font-bold text-page-fg hover:bg-page-btn/10 transition"
        >
          {subscribed ? (
            <>
              <Check className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
              Subscribed
            </>
          ) : (
            <>
              <Mail className="h-3.5 w-3.5" aria-hidden="true" />
              Subscribe
            </>
          )}
        </button>
      </div>

      {showSubscribe && !subscribed && (
        <form
          onSubmit={handleSubscribe}
          className="w-full max-w-xs rounded-2xl border border-page-fg/15 bg-page-card p-3 text-left space-y-2 shadow-xs"
        >
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            aria-label="Email address for updates"
            className="w-full min-h-[40px] rounded-xl border border-border bg-background px-3 text-xs text-foreground outline-none focus:ring-2 focus:ring-primary"
          />
          <label className="flex items-start gap-2 text-[11px] text-page-muted cursor-pointer">
            <input
              type="checkbox"
              checked={consent}
              onChange={(e) => setConsent(e.target.checked)}
              className="mt-0.5"
            />
            <span>I consent to receive updates from @{username}.</span>
          </label>
          <button
            type="submit"
            disabled={subBusy}
            className="w-full min-h-[40px] rounded-xl bg-page-btn text-white text-xs font-bold hover:opacity-95 transition disabled:opacity-60"
          >
            {subBusy ? "Subscribing..." : "Join updates"}
          </button>
        </form>
      )}
    </div>
  );
}
