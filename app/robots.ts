import type { MetadataRoute } from "next";

// A demo with made-up people: nothing here should be indexed by search engines.
export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: "*", disallow: "/" } };
}
