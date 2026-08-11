import { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: [
        "/astera-delivery/",
        "/chevron-delivery/",
        "/mgmt-panel-8472/",
      ],
    },
  };
}
