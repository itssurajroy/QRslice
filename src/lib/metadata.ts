export function panelHead(title: string, description: string) {
  return {
    meta: [
      { title: `${title} | QRslice` },
      { name: "description", content: description },
      { property: "og:title", content: `${title} | QRslice` },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  };
}
