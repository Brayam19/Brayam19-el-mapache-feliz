// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

/// @title USDTRaffle - immutable USDT raffle where a winning number pays out 90% of the pot.
contract USDTRaffle is Ownable, ReentrancyGuard {
    using SafeERC20 for IERC20;

    enum RaffleStatus {
        Active,
        Closed,
        Settled
    }

    struct Raffle {
        uint256 id;
        uint256 ticketPrice;
        uint256 totalTickets;
        uint256 ticketsSold;
        uint256 pot;
        uint256 winningNumber;
        address winner;
        RaffleStatus status;
    }

    uint256 public constant WINNER_BPS = 9000;
    uint256 public constant ADMIN_BPS = 1000;
    uint256 public constant BPS_DENOMINATOR = 10000;

    IERC20 public immutable usdt;
    address public adminFeeAddress;
    uint256 public raffleCount;

    mapping(uint256 => Raffle) private _raffles;
    mapping(uint256 => mapping(uint256 => address)) private _ticketOwner;
    mapping(uint256 => mapping(address => uint256[])) private _ticketsOf;

    event RaffleCreated(uint256 indexed raffleId, uint256 ticketPrice, uint256 totalTickets);
    event TicketsPurchased(uint256 indexed raffleId, address indexed buyer, uint256[] ticketNumbers, uint256 amount);
    event RaffleClosed(uint256 indexed raffleId);
    event RaffleWinnerDeclared(
        uint256 indexed raffleId,
        uint256 winningNumber,
        address indexed winner,
        uint256 winnerAmount,
        uint256 adminAmount
    );
    event AdminFeeAddressUpdated(address indexed previousAddress, address indexed newAddress);

    error InvalidAddress();
    error InvalidTicketPrice();
    error InvalidTotalTickets();
    error UnknownRaffle();
    error RaffleNotActive();
    error RaffleNotSettleable();
    error NoTicketsSelected();
    error TicketOutOfRange(uint256 ticketNumber);
    error TicketAlreadySold(uint256 ticketNumber);
    error NoWinnerForNumber(uint256 ticketNumber);

    constructor(address usdtAddress, address adminFeeAddress_, address initialOwner) Ownable(initialOwner) {
        if (usdtAddress == address(0) || adminFeeAddress_ == address(0) || initialOwner == address(0)) {
            revert InvalidAddress();
        }
        usdt = IERC20(usdtAddress);
        adminFeeAddress = adminFeeAddress_;
    }

    function setAdminFeeAddress(address newAdminFeeAddress) external onlyOwner {
        if (newAdminFeeAddress == address(0)) revert InvalidAddress();
        emit AdminFeeAddressUpdated(adminFeeAddress, newAdminFeeAddress);
        adminFeeAddress = newAdminFeeAddress;
    }

    /// @notice Creates a raffle with `totalTickets` numbers indexed from 0 to totalTickets - 1.
    function createRaffle(uint256 ticketPrice, uint256 totalTickets) external onlyOwner returns (uint256 raffleId) {
        if (ticketPrice == 0) revert InvalidTicketPrice();
        if (totalTickets == 0) revert InvalidTotalTickets();

        raffleId = ++raffleCount;
        _raffles[raffleId] = Raffle({
            id: raffleId,
            ticketPrice: ticketPrice,
            totalTickets: totalTickets,
            ticketsSold: 0,
            pot: 0,
            winningNumber: 0,
            winner: address(0),
            status: RaffleStatus.Active
        });

        emit RaffleCreated(raffleId, ticketPrice, totalTickets);
    }

    function closeRaffle(uint256 raffleId) external onlyOwner {
        Raffle storage raffle = _requireRaffle(raffleId);
        if (raffle.status != RaffleStatus.Active) revert RaffleNotActive();
        raffle.status = RaffleStatus.Closed;
        emit RaffleClosed(raffleId);
    }

    /// @notice Buys the given ticket numbers, pulling `ticketPrice * ticketNumbers.length` USDT from the caller.
    function buyTickets(uint256 raffleId, uint256[] calldata ticketNumbers) external nonReentrant {
        Raffle storage raffle = _requireRaffle(raffleId);
        if (raffle.status != RaffleStatus.Active) revert RaffleNotActive();
        if (ticketNumbers.length == 0) revert NoTicketsSelected();

        mapping(uint256 => address) storage owners = _ticketOwner[raffleId];
        uint256[] storage owned = _ticketsOf[raffleId][msg.sender];

        for (uint256 i = 0; i < ticketNumbers.length; i++) {
            uint256 ticketNumber = ticketNumbers[i];
            if (ticketNumber >= raffle.totalTickets) revert TicketOutOfRange(ticketNumber);
            if (owners[ticketNumber] != address(0)) revert TicketAlreadySold(ticketNumber);
            owners[ticketNumber] = msg.sender;
            owned.push(ticketNumber);
        }

        uint256 amount = raffle.ticketPrice * ticketNumbers.length;
        raffle.ticketsSold += ticketNumbers.length;
        raffle.pot += amount;

        usdt.safeTransferFrom(msg.sender, address(this), amount);

        emit TicketsPurchased(raffleId, msg.sender, ticketNumbers, amount);
    }

    /// @notice Settles a raffle: 90% of the pot goes to the winning ticket owner, 10% to `adminFeeAddress`.
    function settleWinner(uint256 raffleId, uint256 winningNumber) external onlyOwner nonReentrant {
        Raffle storage raffle = _requireRaffle(raffleId);
        if (raffle.status == RaffleStatus.Settled) revert RaffleNotSettleable();
        if (winningNumber >= raffle.totalTickets) revert TicketOutOfRange(winningNumber);

        address winner = _ticketOwner[raffleId][winningNumber];
        if (winner == address(0)) revert NoWinnerForNumber(winningNumber);

        uint256 pot = raffle.pot;
        uint256 winnerAmount = (pot * WINNER_BPS) / BPS_DENOMINATOR;
        uint256 adminAmount = pot - winnerAmount;

        raffle.pot = 0;
        raffle.winningNumber = winningNumber;
        raffle.winner = winner;
        raffle.status = RaffleStatus.Settled;

        if (winnerAmount > 0) usdt.safeTransfer(winner, winnerAmount);
        if (adminAmount > 0) usdt.safeTransfer(adminFeeAddress, adminAmount);

        emit RaffleWinnerDeclared(raffleId, winningNumber, winner, winnerAmount, adminAmount);
    }

    function getRaffle(uint256 raffleId) external view returns (Raffle memory) {
        return _requireRaffleView(raffleId);
    }

    function ticketOwner(uint256 raffleId, uint256 ticketNumber) external view returns (address) {
        return _ticketOwner[raffleId][ticketNumber];
    }

    function ticketsOf(uint256 raffleId, address account) external view returns (uint256[] memory) {
        return _ticketsOf[raffleId][account];
    }

    /// @notice Returns the owner of every ticket number in [start, start + size), address(0) when available.
    function ticketOwners(uint256 raffleId, uint256 start, uint256 size) external view returns (address[] memory) {
        Raffle memory raffle = _requireRaffleView(raffleId);
        if (start >= raffle.totalTickets) return new address[](0);

        uint256 end = start + size;
        if (end > raffle.totalTickets) end = raffle.totalTickets;

        address[] memory owners = new address[](end - start);
        for (uint256 i = start; i < end; i++) {
            owners[i - start] = _ticketOwner[raffleId][i];
        }
        return owners;
    }

    function _requireRaffle(uint256 raffleId) private view returns (Raffle storage raffle) {
        raffle = _raffles[raffleId];
        if (raffle.id == 0) revert UnknownRaffle();
    }

    function _requireRaffleView(uint256 raffleId) private view returns (Raffle memory raffle) {
        raffle = _raffles[raffleId];
        if (raffle.id == 0) revert UnknownRaffle();
    }
}
