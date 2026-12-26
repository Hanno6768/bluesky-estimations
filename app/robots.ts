import type { MetadataRoute } from "next";
import { baseUrl } from "@/lib/site";
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/api/", "/*/projects", "/*/settings", "/*/admin", "/*/auth/"],
    },
    sitemap: new URL("/sitemap.xml", baseUrl()).href,
  };
}
