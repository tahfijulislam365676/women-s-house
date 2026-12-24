    // This avoids loopback TCP connection failures in restricted hosting environments.
    turbopackPluginRuntimeStrategy: "workerThreads",
    // Product image uploads go through a server action (up to 5 MB per image).
    serverActions: { bodySizeLimit: "25mb" },
  },
  cacheComponents: true,
  partialPrefetching: true,
  images: {
    remotePatterns: supabaseHost
      ? [
          {
            protocol: "https",
            hostname: supabaseHost,
            pathname: "/storage/v1/object/public/**",
          },
        ]
      : [],
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
