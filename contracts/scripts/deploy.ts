import { ethers, network } from "hardhat";

/**
 * Deploys USDTRaffle and, when no USDT address is configured (local networks),
 * a MockUSDT token so the frontend can be exercised end to end.
 *
 * Env:
 *  - USDT_ADDRESS      ERC-20 USDT address on the target network (optional on localhost)
 *  - ADMIN_FEE_ADDRESS wallet receiving the 10% fee (defaults to the deployer)
 *  - INITIAL_RAFFLE     "true" to create a 1000-ticket raffle right after deploy
 *  - TICKET_PRICE_USDT  ticket price in whole USDT for the initial raffle (default 1)
 */
async function main() {
  const [deployer] = await ethers.getSigners();
  console.log(`Network: ${network.name}`);
  console.log(`Deployer: ${deployer.address}`);

  let usdtAddress = process.env.USDT_ADDRESS;
  let usdtDecimals = 6;

  if (!usdtAddress) {
    const mock = await ethers.deployContract("MockUSDT");
    await mock.waitForDeployment();
    usdtAddress = await mock.getAddress();
    console.log(`MockUSDT deployed at ${usdtAddress}`);
  } else {
    const token = await ethers.getContractAt("IERC20Metadata", usdtAddress);
    usdtDecimals = Number(await token.decimals());
  }

  const adminFeeAddress = process.env.ADMIN_FEE_ADDRESS ?? deployer.address;
  const raffle = await ethers.deployContract("USDTRaffle", [usdtAddress, adminFeeAddress, deployer.address]);
  await raffle.waitForDeployment();

  const raffleAddress = await raffle.getAddress();
  console.log(`USDTRaffle deployed at ${raffleAddress}`);
  console.log(`USDT: ${usdtAddress} | adminFeeAddress: ${adminFeeAddress}`);

  if (process.env.INITIAL_RAFFLE === "true") {
    const ticketPrice = ethers.parseUnits(process.env.TICKET_PRICE_USDT ?? "1", usdtDecimals);
    const tx = await raffle.createRaffle(ticketPrice, 1000);
    await tx.wait();
    console.log(`Raffle #1 created: 1000 tickets at ${process.env.TICKET_PRICE_USDT ?? "1"} USDT`);
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
