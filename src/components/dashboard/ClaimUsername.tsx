import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Logo } from "@/components/Logo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { validateUsername, PUBLIC_HOST } from "@/lib/validation";

export type Availability = "idle" | "checking" | "available" | "taken" | "invalid";

export function useUsernameAvailability(value: string, current?: string) {
  const [state, setState] = useState<Availability>("idle");
  const [msg, setMsg] = useState("");
  useEffect(() => {
    if (!value) {
      setState("idle");
      setMsg("");
      return;
    }
    const v = validateUsername(value);
    if (!v.ok) {
      setState("invalid");
      setMsg(v.message);
      return;
    }
    if (value === current) {
      setState("available");
      setMsg("This is your current username");
      return;
    }
    setState("checking");
    setMsg("Checking...");
    const t = setTimeout(async () => {
      const { data, error } = await supabase.rpc("username_available", { _username: value });
      if (error) {
        setState("idle");
        setMsg("");
        return;
      }
      if (!data) {
        setState("taken");
        setMsg("Taken");
      } else {
        setState("available");
        setMsg("Available");
      }
    }, 400);
    return () => clearTimeout(t);
  }, [value, current]);
  return { state, msg };
}

export function AvailabilityText({ state, msg }: { state: Availability; msg: string }) {
  const cls =
    state === "available"
      ? "text-success"
      : state === "taken" || state === "invalid"
        ? "text-destructive"
        : "text-muted-foreground";
  return msg ? <p className={`text-sm font-medium ${cls}`}>{msg}</p> : null;
}

export function ClaimUsername({
  defaultName,
  onClaimed,
}: {
  defaultName: string;
  onClaimed?: () => void;
}) {
  const qc = useQueryClient();
  const [value, setValue] = useState(() => {
    try {
      return sessionStorage.getItem("preferred_username") || "";
    } catch {
      return "";
    }
  });
  const { state, msg } = useUsernameAvailability(value);
  const [busy, setBusy] = useState(false);
  async function claim() {
    setBusy(true);
    const { data: u } = await supabase.auth.getUser();
    if (!u.user) {
      setBusy(false);
      toast.error("Please sign in again.");
      return;
    }
    const { data: claimed, error } = await supabase
      .from("profiles")
      .insert({ user_id: u.user.id, username: value, display_name: defaultName.slice(0, 50) })
      .select()
      .single();
    setBusy(false);
    if (error) {
      toast.error(
        error.code === "23505"
          ? "That username was just taken. Try another."
          : error.message.includes("reserved")
            ? "This username is reserved"
            : "Something went wrong, try again",
      );
      return;
    }
    try {
      sessionStorage.removeItem("preferred_username");
    } catch {
      // ignore storage access errors in private/iframe browsing
    }
    toast("Your link is ready");
    if (claimed) {
      try {
        sessionStorage.setItem("qrslice-profile", claimed.id);
      } catch {
        // ignore storage errors
      }
      qc.setQueryData(["my-profile"], claimed);
    }
    qc.invalidateQueries({ queryKey: ["my-profiles"] });
    qc.invalidateQueries({ queryKey: ["my-profile"] });
    onClaimed?.();
  }
  return (
    <div className="flex min-h-screen flex-col bg-pale">
      <div className="container-app py-5">
        <Logo />
      </div>
      <div className="flex flex-1 justify-center px-4 pt-6 md:pt-16">
        <div className="w-full max-w-md rounded-2xl border border-border bg-card p-6 md:p-8">
          <p className="label-tiny text-primary">
            Welcome{defaultName ? `, ${defaultName.split(" ")[0]}` : ""}
          </p>
          <h1 className="mt-2 text-[28px]">Claim your link</h1>
          <form
            className="mt-6 space-y-3"
            onSubmit={(e) => {
              e.preventDefault();
              if (state === "available") claim();
            }}
          >
            <label htmlFor="u" className="block text-sm font-semibold">
              Username
            </label>
            <div className="flex items-center rounded-xl border border-input focus-within:ring-2 focus-within:ring-ring">
              <span className="pl-3 text-muted-foreground">{PUBLIC_HOST}/</span>
              <input
                id="u"
                autoFocus
                value={value}
                maxLength={30}
                onChange={(e) => setValue(e.target.value.toLowerCase().replace(/\s/g, ""))}
                className="h-11 min-w-0 flex-1 rounded-r-xl bg-transparent pr-3 outline-none"
              />
            </div>
            <AvailabilityText state={state} msg={msg} />
            <p className="text-sm text-muted-foreground">
              3-30 characters, lowercase letters, numbers, underscore only.
            </p>
            <Button className="w-full" disabled={state !== "available" || busy}>
              {busy ? "Claiming..." : "Claim"}
            </Button>
          </form>
        </div>
      </div>
    </div>
  );
}
export { Input };
