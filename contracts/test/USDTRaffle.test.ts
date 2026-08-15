import { expect } from "chai";
import { ethers } from "hardhat";
import { loadFixture } from "@nomicfoundation/hardhat-network-helpers";

const TICKET_PRICE = ethers.parseUnits("1", 6);
const TOTAL_TICKETS = 1000n;

async function deployFixture() {
  const [owner, adminFee, alice, bob] = await ethers.getSigners();

  const usdt = await ethers.deployContract("MockUSDT");
  const raffle = await ethers.deployContract("USDTRaffle", [
    await usdt.getAddress(),
    adminFee.address,
    owner.address,
  ]);

  for (const account of [alice, bob]) {
    await usdt.mint(account.address, ethers.parseUnits("10000", 6));
    await usdt.connect(account).approve(await raffle.getAddress(), ethers.MaxUint256);
  }

  await raffle.createRaffle(TICKET_PRICE, TOTAL_TICKETS);

  return { owner, adminFee, alice, bob, usdt, raffle };
}

describe("USDTRaffle", () => {
  describe("createRaffle", () => {
    it("stores the raffle as Active and emits RaffleCreated", async () => {
      const { raffle } = await loadFixture(deployFixture);

      const stored = await raffle.getRaffle(1);
      expect(stored.ticketPrice).to.equal(TICKET_PRICE);
      expect(stored.totalTickets).to.equal(TOTAL_TICKETS);
      expect(stored.status).to.equal(0);

      await expect(raffle.createRaffle(TICKET_PRICE, 500))
        .to.emit(raffle, "RaffleCreated")
        .withArgs(2, TICKET_PRICE, 500);
    });

    it("rejects non-owners and invalid parameters", async () => {
      const { raffle, alice } = await loadFixture(deployFixture);

      await expect(raffle.connect(alice).createRaffle(TICKET_PRICE, TOTAL_TICKETS)).to.be.revertedWithCustomError(
        raffle,
        "OwnableUnauthorizedAccount",
      );
      await expect(raffle.createRaffle(0, TOTAL_TICKETS)).to.be.revertedWithCustomError(raffle, "InvalidTicketPrice");
      await expect(raffle.createRaffle(TICKET_PRICE, 0)).to.be.revertedWithCustomError(raffle, "InvalidTotalTickets");
    });
  });

  describe("buyTickets", () => {
    it("pulls the exact USDT amount and records ownership", async () => {
      const { raffle, usdt, alice } = await loadFixture(deployFixture);

      await expect(raffle.connect(alice).buyTickets(1, [7, 42, 999])).to.changeTokenBalances(
        usdt,
        [alice, raffle],
        [-TICKET_PRICE * 3n, TICKET_PRICE * 3n],
      );

      expect(await raffle.ticketOwner(1, 7)).to.equal(alice.address);
      expect(await raffle.ticketsOf(1, alice.address)).to.deep.equal([7n, 42n, 999n]);

      const stored = await raffle.getRaffle(1);
      expect(stored.ticketsSold).to.equal(3);
      expect(stored.pot).to.equal(TICKET_PRICE * 3n);
    });

    it("emits TicketsPurchased", async () => {
      const { raffle, alice } = await loadFixture(deployFixture);

      await expect(raffle.connect(alice).buyTickets(1, [1, 2]))
        .to.emit(raffle, "TicketsPurchased")
        .withArgs(1, alice.address, [1, 2], TICKET_PRICE * 2n);
    });

    it("reverts on sold, out-of-range or empty selections", async () => {
      const { raffle, alice, bob } = await loadFixture(deployFixture);

      await raffle.connect(alice).buyTickets(1, [10]);

      await expect(raffle.connect(bob).buyTickets(1, [10]))
        .to.be.revertedWithCustomError(raffle, "TicketAlreadySold")
        .withArgs(10);
      await expect(raffle.connect(bob).buyTickets(1, [1000]))
        .to.be.revertedWithCustomError(raffle, "TicketOutOfRange")
        .withArgs(1000);
      await expect(raffle.connect(bob).buyTickets(1, [])).to.be.revertedWithCustomError(raffle, "NoTicketsSelected");
      await expect(raffle.connect(bob).buyTickets(99, [1])).to.be.revertedWithCustomError(raffle, "UnknownRaffle");
    });

    it("reverts when the same number is repeated in one call", async () => {
      const { raffle, alice } = await loadFixture(deployFixture);

      await expect(raffle.connect(alice).buyTickets(1, [5, 5]))
        .to.be.revertedWithCustomError(raffle, "TicketAlreadySold")
        .withArgs(5);
    });

    it("reverts once the raffle is closed", async () => {
      const { raffle, alice } = await loadFixture(deployFixture);

      await raffle.closeRaffle(1);
      await expect(raffle.connect(alice).buyTickets(1, [3])).to.be.revertedWithCustomError(raffle, "RaffleNotActive");
    });

    it("reverts when the buyer has not approved enough USDT", async () => {
      const { raffle, usdt, owner } = await loadFixture(deployFixture);

      await usdt.mint(owner.address, TICKET_PRICE);
      await expect(raffle.buyTickets(1, [4])).to.be.revertedWithCustomError(usdt, "ERC20InsufficientAllowance");
    });
  });

  describe("settleWinner", () => {
    it("splits the pot 90/10 between winner and adminFeeAddress", async () => {
      const { raffle, usdt, alice, bob, adminFee } = await loadFixture(deployFixture);

      await raffle.connect(alice).buyTickets(1, [1, 2, 3, 4, 5]);
      await raffle.connect(bob).buyTickets(1, [777]);

      const pot = TICKET_PRICE * 6n;
      const winnerAmount = (pot * 9000n) / 10000n;
      const adminAmount = pot - winnerAmount;

      await expect(raffle.settleWinner(1, 777)).to.changeTokenBalances(
        usdt,
        [bob, adminFee, raffle],
        [winnerAmount, adminAmount, -pot],
      );

      const stored = await raffle.getRaffle(1);
      expect(stored.status).to.equal(2);
      expect(stored.winner).to.equal(bob.address);
      expect(stored.winningNumber).to.equal(777);
      expect(stored.pot).to.equal(0);
    });

    it("emits RaffleWinnerDeclared", async () => {
      const { raffle, alice } = await loadFixture(deployFixture);

      await raffle.connect(alice).buyTickets(1, [123]);
      const pot = TICKET_PRICE;

      await expect(raffle.settleWinner(1, 123))
        .to.emit(raffle, "RaffleWinnerDeclared")
        .withArgs(1, 123, alice.address, (pot * 9000n) / 10000n, pot - (pot * 9000n) / 10000n);
    });

    it("only allows the owner and only once", async () => {
      const { raffle, alice } = await loadFixture(deployFixture);

      await raffle.connect(alice).buyTickets(1, [8]);

      await expect(raffle.connect(alice).settleWinner(1, 8)).to.be.revertedWithCustomError(
        raffle,
        "OwnableUnauthorizedAccount",
      );

      await raffle.settleWinner(1, 8);
      await expect(raffle.settleWinner(1, 8)).to.be.revertedWithCustomError(raffle, "RaffleNotSettleable");
    });

    it("reverts when the winning number was never sold", async () => {
      const { raffle, alice } = await loadFixture(deployFixture);

      await raffle.connect(alice).buyTickets(1, [8]);
      await expect(raffle.settleWinner(1, 9))
        .to.be.revertedWithCustomError(raffle, "NoWinnerForNumber")
        .withArgs(9);
      await expect(raffle.settleWinner(1, 1000))
        .to.be.revertedWithCustomError(raffle, "TicketOutOfRange")
        .withArgs(1000);
    });
  });

  describe("views and admin", () => {
    it("ticketOwners returns a clamped page of owners", async () => {
      const { raffle, alice } = await loadFixture(deployFixture);

      await raffle.connect(alice).buyTickets(1, [0, 2]);

      const page = await raffle.ticketOwners(1, 0, 3);
      expect(page).to.deep.equal([alice.address, ethers.ZeroAddress, alice.address]);
      expect(await raffle.ticketOwners(1, 998, 50)).to.have.length(2);
      expect(await raffle.ticketOwners(1, 1000, 10)).to.have.length(0);
    });

    it("lets the owner rotate the admin fee address", async () => {
      const { raffle, alice, adminFee } = await loadFixture(deployFixture);

      await expect(raffle.setAdminFeeAddress(alice.address))
        .to.emit(raffle, "AdminFeeAddressUpdated")
        .withArgs(adminFee.address, alice.address);
      expect(await raffle.adminFeeAddress()).to.equal(alice.address);

      await expect(raffle.connect(alice).setAdminFeeAddress(alice.address)).to.be.revertedWithCustomError(
        raffle,
        "OwnableUnauthorizedAccount",
      );
      await expect(raffle.setAdminFeeAddress(ethers.ZeroAddress)).to.be.revertedWithCustomError(
        raffle,
        "InvalidAddress",
      );
    });
  });
});
