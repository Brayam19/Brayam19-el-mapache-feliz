/** @type {import('next').NextConfig} */
const nextConfig = {
  webpack: (config) => {
    // Optional peer deps pulled in by @coinbase/cdp-sdk (via the Base Account
    // connector) that we never use; they are not published as hard deps.
    config.resolve.alias = {
      ...config.resolve.alias,
      "@x402/core/client": false,
      "@x402/evm": false,
      "@x402/evm/exact/client": false,
      "@x402/evm/upto/client": false,
      "@x402/svm/exact/client": false,
      "@react-native-async-storage/async-storage": false,
    };
    config.externals.push("pino-pretty", "lokijs", "encoding");
    return config;
  },
};

export default nextConfig;
