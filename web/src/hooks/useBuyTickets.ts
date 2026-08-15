"use client";

import { useCallback, useState } from "react";
import { maxUint256, parseUnits } from "viem";
import { useAccount, useConfig, useWriteContract } from "wagmi";
import { readContract, waitForTransactionReceipt } from "wagmi/actions";

import type { RaffleRow } from "@/lib/supabase/types";
import { erc20Abi, raffleContractAddress, usdtAddress, usdtDecimals, usdtRaffleAbi } from "@/lib/web3/contracts";

export type BuyStep = "idle" | "approving" | "buying" | "recording" | "success" | "error";

export function useBuyTickets(raffle: RaffleRow | null) {
  const { address, chainId } = useAccount();
  const config = useConfig();
  const { writeContractAsync } = useWriteContract();

  const [step, setStep] = useState<BuyStep>("idle");
  const [error, setError] = useState<string | null>(null);
  const [txHash, setTxHash] = useState<`0x${string}` | null>(null);

  const isContractConfigured = Boolean(raffleContractAddress && usdtAddress && raffle?.onchain_id != null);

  const buy = useCallback(
    async (ticketNumbers: number[]) => {
      setError(null);
      setTxHash(null);

      if (!address) {
        setError("Conecta tu billetera para comprar boletos.");
        setStep("error");
        return;
      }
      if (!raffle || !isContractConfigured || !raffleContractAddress || !usdtAddress) {
        setError("El contrato aún no está configurado. Define NEXT_PUBLIC_RAFFLE_CONTRACT_ADDRESS y NEXT_PUBLIC_USDT_ADDRESS.");
        setStep("error");
        return;
      }
      if (ticketNumbers.length === 0) {
        setError("Selecciona al menos un número.");
        setStep("error");
        return;
      }

      const onchainRaffleId = BigInt(raffle.onchain_id ?? 0);
      const amount = parseUnits(String(raffle.ticket_price), usdtDecimals) * BigInt(ticketNumbers.length);

      try {
        const allowance = await readContract(config, {
          address: usdtAddress,
          abi: erc20Abi,
          functionName: "allowance",
          args: [address, raffleContractAddress],
        });

        if (allowance < amount) {
          setStep("approving");
          const approveHash = await writeContractAsync({
            address: usdtAddress,
            abi: erc20Abi,
            functionName: "approve",
            args: [raffleContractAddress, maxUint256],
          });
          await waitForTransactionReceipt(config, { hash: approveHash });
        }

        setStep("buying");
        const hash = await writeContractAsync({
          address: raffleContractAddress,
          abi: usdtRaffleAbi,
          functionName: "buyTickets",
          args: [onchainRaffleId, ticketNumbers.map((ticketNumber) => BigInt(ticketNumber))],
        });
        setTxHash(hash);
        await waitForTransactionReceipt(config, { hash });

        setStep("recording");
        const response = await fetch("/api/tickets", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            raffleId: raffle.id,
            ticketNumbers,
            ownerAddress: address,
            transactionHash: hash,
            chainId,
          }),
        });

        if (!response.ok) {
          const body = (await response.json().catch(() => ({}))) as { error?: string };
          throw new Error(body.error ?? "La compra se confirmó on-chain pero no se pudo registrar en la base de datos.");
        }

        setStep("success");
      } catch (caught) {
        setError(caught instanceof Error ? caught.message : "La transacción falló.");
        setStep("error");
      }
    },
    [address, chainId, config, isContractConfigured, raffle, writeContractAsync],
  );

  return { buy, step, error, txHash, isContractConfigured, reset: () => setStep("idle") };
}
