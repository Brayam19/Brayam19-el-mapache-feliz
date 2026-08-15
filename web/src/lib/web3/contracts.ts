import type { Address } from "viem";

export const usdtRaffleAbi = [
  {
    type: "function",
    name: "buyTickets",
    stateMutability: "nonpayable",
    inputs: [
      { name: "raffleId", type: "uint256" },
      { name: "ticketNumbers", type: "uint256[]" },
    ],
    outputs: [],
  },
  {
    type: "function",
    name: "getRaffle",
    stateMutability: "view",
    inputs: [{ name: "raffleId", type: "uint256" }],
    outputs: [
      {
        type: "tuple",
        components: [
          { name: "id", type: "uint256" },
          { name: "ticketPrice", type: "uint256" },
          { name: "totalTickets", type: "uint256" },
          { name: "ticketsSold", type: "uint256" },
          { name: "pot", type: "uint256" },
          { name: "winningNumber", type: "uint256" },
          { name: "winner", type: "address" },
          { name: "status", type: "uint8" },
        ],
      },
    ],
  },
  {
    type: "function",
    name: "ticketOwners",
    stateMutability: "view",
    inputs: [
      { name: "raffleId", type: "uint256" },
      { name: "start", type: "uint256" },
      { name: "size", type: "uint256" },
    ],
    outputs: [{ type: "address[]" }],
  },
  {
    type: "event",
    name: "TicketsPurchased",
    inputs: [
      { name: "raffleId", type: "uint256", indexed: true },
      { name: "buyer", type: "address", indexed: true },
      { name: "ticketNumbers", type: "uint256[]", indexed: false },
      { name: "amount", type: "uint256", indexed: false },
    ],
  },
  {
    type: "event",
    name: "RaffleWinnerDeclared",
    inputs: [
      { name: "raffleId", type: "uint256", indexed: true },
      { name: "winningNumber", type: "uint256", indexed: false },
      { name: "winner", type: "address", indexed: true },
      { name: "winnerAmount", type: "uint256", indexed: false },
      { name: "adminAmount", type: "uint256", indexed: false },
    ],
  },
] as const;

export const erc20Abi = [
  {
    type: "function",
    name: "allowance",
    stateMutability: "view",
    inputs: [
      { name: "owner", type: "address" },
      { name: "spender", type: "address" },
    ],
    outputs: [{ type: "uint256" }],
  },
  {
    type: "function",
    name: "approve",
    stateMutability: "nonpayable",
    inputs: [
      { name: "spender", type: "address" },
      { name: "amount", type: "uint256" },
    ],
    outputs: [{ type: "bool" }],
  },
  {
    type: "function",
    name: "balanceOf",
    stateMutability: "view",
    inputs: [{ name: "account", type: "address" }],
    outputs: [{ type: "uint256" }],
  },
  {
    type: "function",
    name: "decimals",
    stateMutability: "view",
    inputs: [],
    outputs: [{ type: "uint8" }],
  },
] as const;

function asAddress(value: string | undefined): Address | undefined {
  return value && /^0x[0-9a-fA-F]{40}$/.test(value) ? (value as Address) : undefined;
}

export const raffleContractAddress = asAddress(process.env.NEXT_PUBLIC_RAFFLE_CONTRACT_ADDRESS);
export const usdtAddress = asAddress(process.env.NEXT_PUBLIC_USDT_ADDRESS);
export const usdtDecimals = Number(process.env.NEXT_PUBLIC_USDT_DECIMALS ?? 6);
