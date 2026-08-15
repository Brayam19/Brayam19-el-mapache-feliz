import { getDefaultConfig } from "@rainbow-me/rainbowkit";
import { metaMaskWallet, trustWallet, walletConnectWallet, injectedWallet } from "@rainbow-me/rainbowkit/wallets";
import { bsc, bscTestnet, polygon, polygonAmoy } from "wagmi/chains";
import { http } from "wagmi";

export const supportedChains = [bsc, bscTestnet, polygon, polygonAmoy] as const;

const walletConnectProjectId = process.env.NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID ?? "";

export const wagmiConfig = getDefaultConfig({
  appName: "El Mapache Feliz",
  projectId: walletConnectProjectId || "el-mapache-feliz-dev",
  chains: supportedChains,
  ssr: true,
  wallets: [
    {
      groupName: "Recomendadas",
      wallets: [metaMaskWallet, trustWallet, walletConnectWallet, injectedWallet],
    },
  ],
  transports: {
    [bsc.id]: http(process.env.NEXT_PUBLIC_BSC_RPC_URL),
    [bscTestnet.id]: http(process.env.NEXT_PUBLIC_BSC_TESTNET_RPC_URL),
    [polygon.id]: http(process.env.NEXT_PUBLIC_POLYGON_RPC_URL),
    [polygonAmoy.id]: http(process.env.NEXT_PUBLIC_POLYGON_AMOY_RPC_URL),
  },
});

export const explorerByChainId: Record<number, string> = {
  [bsc.id]: "https://bscscan.com",
  [bscTestnet.id]: "https://testnet.bscscan.com",
  [polygon.id]: "https://polygonscan.com",
  [polygonAmoy.id]: "https://amoy.polygonscan.com",
};

export function explorerTxUrl(chainId: number | null | undefined, hash: string) {
  const base = explorerByChainId[chainId ?? 0] ?? explorerByChainId[bscTestnet.id];
  return `${base}/tx/${hash}`;
}

export function explorerAddressUrl(chainId: number | null | undefined, address: string) {
  const base = explorerByChainId[chainId ?? 0] ?? explorerByChainId[bscTestnet.id];
  return `${base}/address/${address}`;
}
