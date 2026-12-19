import { Link } from "@tanstack/react-router";
import { Logo } from "./Logo";
import { Button } from "./ui/button";
export function ProfileNotFound() {
  return (
    <main
      id="main-content"
      tabIndex={-1}
      className="flex min-h-screen flex-col items-center justify-center gap-5 bg-pale px-4 text-center"
    >
      <Logo />
      <h1 className="text-[28px] text-violet-ink">This page doesn't exist yet.</h1>
      <p className="text-muted-foreground">
        The link might be mistyped, or the name is still free to claim.
      </p>
      <Button asChild>
        <Link to="/sign-up">Create your own page</Link>
      </Button>
    </main>
  );
}
export function FriendlyError() {
  return (
    <main
      id="main-content"
      tabIndex={-1}
      className="flex min-h-screen flex-col items-center justify-center gap-4 bg-pale px-4 text-center"
    >
      <h1 className="text-[28px] text-violet-ink">We couldn't load this page.</h1>
      <p className="text-muted-foreground">Please try again in a moment.</p>
      <Button onClick={() => window.location.reload()}>Try again</Button>
    </main>
  );
}
