import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "MAD Beauty",
    short_name: "MAD Beauty",
    start_url: "/",
    display: "standalone",
    background_color: "#f7f5f4",
    theme_color: "#f7f5f4",
    icons: [{ src: "/icon-512.png", sizes: "512x512", type: "image/png" }],
  };
}
