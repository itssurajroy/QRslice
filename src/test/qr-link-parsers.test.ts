import { describe, expect, it } from "vitest";
import {
  parseDiscord,
  parseFacebook,
  parseGmail,
  parseLine,
  parseLinkedIn,
  parsePinterest,
  parseReddit,
  parseSms,
  parseSnapchat,
  parseTelegram,
  parseTikTok,
  parseX,
  parseYouTube,
  type LinkParseResult,
} from "@/lib/qr-link-parsers";

/**
 * Social/messaging/content link parsers: a pasted handle or link must
 * encode exactly one canonical destination, and app screens, invite
 * links and look-alike shapes must be rejected with a specific message
 * instead of being trimmed into a wrong profile.
 */
function payload(result: LinkParseResult): string {
  if (!result.ok) throw new Error(`expected ok, got: ${result.error}`);
  return result.payload;
}

function error(result: LinkParseResult): string {
  if (result.ok) throw new Error(`expected rejection, got: ${result.payload}`);
  return result.error;
}

describe("LinkedIn parser", () => {
  it("accepts in/company/school links and bare usernames", () => {
    expect(payload(parseLinkedIn("your-name"))).toBe("https://www.linkedin.com/in/your-name");
    expect(payload(parseLinkedIn("https://www.linkedin.com/company/your-company"))).toBe(
      "https://www.linkedin.com/company/your-company",
    );
    expect(payload(parseLinkedIn("linkedin.com/school/your-school"))).toBe(
      "https://www.linkedin.com/school/your-school",
    );
  });

  it("rejects underscores and edge hyphens LinkedIn does not allow", () => {
    expect(error(parseLinkedIn("https://linkedin.com/in/john_doe"))).toContain("school");
    expect(error(parseLinkedIn("-your-name"))).toContain("no underscores");
  });
});

describe("Telegram parser", () => {
  it("accepts usernames, t.me links and the t.me/s/ preview form", () => {
    expect(payload(parseTelegram("@yourchannel"))).toBe("https://t.me/yourchannel");
    expect(payload(parseTelegram("https://t.me/s/yourchannel"))).toBe("https://t.me/yourchannel");
  });

  it("rejects invite and share links", () => {
    expect(error(parseTelegram("https://t.me/+AbCdEf123456"))).toContain("Invite");
    expect(error(parseTelegram("https://t.me/joinchat/AbCdEf123"))).toContain("invite");
    expect(error(parseTelegram("https://t.me/share/url?url=x"))).toContain("invite");
  });
});

describe("Facebook parser", () => {
  it("accepts Page usernames, profile.php, people/ and legacy pages/ links", () => {
    expect(payload(parseFacebook("yourpage"))).toBe("https://www.facebook.com/yourpage");
    expect(payload(parseFacebook("https://facebook.com/profile.php?id=100012345678"))).toBe(
      "https://www.facebook.com/profile.php?id=100012345678",
    );
    expect(payload(parseFacebook("https://facebook.com/people/Jane-Doe/100012345678"))).toBe(
      "https://www.facebook.com/people/Jane-Doe/100012345678",
    );
    expect(payload(parseFacebook("https://facebook.com/pages/Your-Page/123456789"))).toBe(
      "https://www.facebook.com/pages/Your-Page/123456789",
    );
  });

  it("rejects feature paths and short links instead of encoding them as Pages", () => {
    expect(error(parseFacebook("https://facebook.com/groups/mygroup"))).toContain("feature");
    expect(error(parseFacebook("https://facebook.com/events/123456"))).toContain("feature");
    expect(error(parseFacebook("https://fb.watch/abc123XYZ"))).toContain("fb.watch");
    expect(error(parseFacebook("your..page"))).toContain("dot");
  });
});

describe("X parser", () => {
  it("accepts handles and profile links", () => {
    expect(payload(parseX("@yourbrand"))).toBe("https://x.com/yourbrand");
    expect(payload(parseX("https://twitter.com/yourbrand"))).toBe("https://x.com/yourbrand");
  });

  it("rejects app screens and post links", () => {
    expect(error(parseX("https://x.com/home"))).toContain("app screen");
    expect(error(parseX("https://x.com/yourbrand/status/123456789"))).toContain("one post");
  });
});

describe("YouTube parser", () => {
  it("accepts handles, watch, Shorts, live, playlist and legacy channel links", () => {
    expect(payload(parseYouTube("@yourchannel"))).toBe("https://www.youtube.com/@yourchannel");
    expect(payload(parseYouTube("https://youtu.be/dQw4w9WgXcQ?t=42"))).toBe(
      "https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=42",
    );
    expect(payload(parseYouTube("https://youtube.com/live/dQw4w9WgXcQ"))).toBe(
      "https://www.youtube.com/live/dQw4w9WgXcQ",
    );
    expect(payload(parseYouTube("https://youtube.com/c/YourChannel"))).toBe(
      "https://www.youtube.com/c/YourChannel",
    );
  });

  it("rejects links without a valid video or channel identifier", () => {
    expect(error(parseYouTube("https://youtube.com/watch?v=short"))).toContain("video ID");
    expect(error(parseYouTube("https://youtube.com/results?search_query=qr"))).toContain("channel");
  });
});

describe("TikTok parser", () => {
  it("accepts usernames and profile/video links", () => {
    expect(payload(parseTikTok("@yourbrand"))).toBe("https://www.tiktok.com/@yourbrand");
    expect(payload(parseTikTok("https://tiktok.com/@yourbrand/video/1234567890123"))).toBe(
      "https://www.tiktok.com/@yourbrand/video/1234567890123",
    );
  });

  it("rejects short links with a specific message", () => {
    expect(error(parseTikTok("https://vm.tiktok.com/ZMabc123/"))).toContain("vm.tiktok.com");
    expect(error(parseTikTok("https://tiktok.com/t/ZMabc123/"))).toContain("tiktok.com/t/");
  });
});

describe("Discord parser", () => {
  it("accepts invite links and bare codes", () => {
    expect(payload(parseDiscord("discord.gg/yourserver"))).toBe("https://discord.gg/yourserver");
    expect(payload(parseDiscord("https://discord.com/invite/yourserver"))).toBe(
      "https://discord.gg/yourserver",
    );
  });

  it("rejects channel and profile links", () => {
    expect(error(parseDiscord("https://discord.com/channels/123/456"))).toContain("invite");
  });
});

describe("Snapchat and LINE parsers", () => {
  it("accepts add and @ profile forms, rejects short links", () => {
    expect(payload(parseSnapchat("yourbrand"))).toBe("https://www.snapchat.com/add/yourbrand");
    expect(payload(parseSnapchat("https://snapchat.com/@yourbrand"))).toBe(
      "https://www.snapchat.com/add/yourbrand",
    );
    expect(error(parseSnapchat("https://t.snapchat.com/abc123"))).toContain("t.snapchat.com");
  });

  it("accepts personal and official LINE IDs, rejects lin.ee", () => {
    expect(payload(parseLine("your.id"))).toBe("https://line.me/ti/p/~your.id");
    expect(payload(parseLine("@yourshop"))).toBe("https://line.me/R/ti/p/@yourshop");
    expect(error(parseLine("https://lin.ee/abc123"))).toContain("lin.ee");
  });
});

describe("SMS and Gmail parsers", () => {
  it("builds SMSTO payloads and normalises the 00 dialling prefix", () => {
    expect(payload(parseSms("+91 98765 43210", "Hi there"))).toBe("SMSTO:+919876543210:Hi there");
    expect(payload(parseSms("0091 98765 43210"))).toBe("SMSTO:+919876543210");
    expect(error(parseSms("call9876543210"))).toContain("only the mobile number");
  });

  it("builds a Gmail compose link and rejects over-long subjects", () => {
    expect(payload(parseGmail("hello@yourshop.com", "Order help"))).toContain(
      "mail.google.com/mail/?view=cm",
    );
    expect(error(parseGmail("hello@yourshop.com", "x".repeat(121)))).toContain("120");
    expect(error(parseGmail("not-an-email"))).toContain("complete email");
  });
});

describe("Reddit and Pinterest parsers", () => {
  it("rejects feed and pin links that are not communities or profiles", () => {
    expect(payload(parseReddit("r/yourcommunity"))).toBe("https://www.reddit.com/r/yourcommunity");
    expect(error(parseReddit("r/all"))).toContain("feeds");
    expect(error(parsePinterest("https://pinterest.com/pin/123456789/"))).toContain("pin");
  });
});
