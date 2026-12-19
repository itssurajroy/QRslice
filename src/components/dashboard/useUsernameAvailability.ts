import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { validateUsername } from "@/lib/validation";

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
    let alive = true;
    const t = setTimeout(async () => {
      try {
        const { data, error } = await supabase.rpc("username_available", { _username: value });
        if (!alive) return;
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
      } catch {
        if (!alive) return;
        setState("idle");
        setMsg("");
      }
    }, 400);
    return () => {
      alive = false;
      clearTimeout(t);
    };
  }, [value, current]);
  return { state, msg };
}
