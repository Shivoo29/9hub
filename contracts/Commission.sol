// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/security/ReentrancyGuard.sol";
import "@openzeppelin/contracts/token/ERC20/IERC20.sol";

/**
 * @title Commission Contract
 * @notice Handles payment distribution, escrow, and commission calculations
 * @dev Supports both native currency and ERC20 tokens
 */
contract Commission is Ownable, ReentrancyGuard {

    // ============ State Variables ============

    /// @notice MineHub main contract address
    address public mineHubContract;

    /// @notice Minimum escrow period in seconds (1 hour)
    uint256 public constant MIN_ESCROW_PERIOD = 3600;

    /// @notice Maximum escrow period in seconds (30 days)
    uint256 public constant MAX_ESCROW_PERIOD = 2592000;

    // ============ Structs ============

    struct Escrow {
        uint256 id;
        address requester;
        address[] lenders;
        uint256 totalAmount;
        uint256 communityCommission;
        uint256 platformFee;
        uint256 createdAt;
        uint256 releaseAt;
        bool isReleased;
        bool isCancelled;
        mapping(address => uint256) lenderAllocations;
    }

    struct Payout {
        address recipient;
        uint256 amount;
        uint256 paidAt;
        uint256 escrowId;
    }

    // ============ Mappings ============

    mapping(uint256 => Escrow) public escrows;
    mapping(address => uint256) public pendingWithdrawals;
    mapping(address => Payout[]) public payoutHistory;
    mapping(address => uint256) public totalEarnings;

    // ============ Counters ============

    uint256 public totalEscrows;
    uint256 public totalPayouts;
    uint256 public totalVolume;

    // ============ Events ============

    event EscrowCreated(uint256 indexed escrowId, address indexed requester, uint256 amount);
    event EscrowReleased(uint256 indexed escrowId, uint256 totalAmount);
    event EscrowCancelled(uint256 indexed escrowId, uint256 refundAmount);
    event PaymentDistributed(uint256 indexed escrowId, address indexed recipient, uint256 amount);
    event WithdrawalProcessed(address indexed recipient, uint256 amount);
    event LenderAdded(uint256 indexed escrowId, address indexed lender, uint256 allocation);

    // ============ Modifiers ============

    modifier onlyMineHub() {
        require(msg.sender == mineHubContract, "Only MineHub contract");
        _;
    }

    modifier escrowExists(uint256 _escrowId) {
        require(_escrowId > 0 && _escrowId <= totalEscrows, "Escrow does not exist");
        _;
    }

    // ============ Constructor ============

    constructor(address _mineHubContract) {
        require(_mineHubContract != address(0), "Invalid MineHub address");
        mineHubContract = _mineHubContract;
    }

    // ============ Escrow Functions ============

    /**
     * @notice Create a new escrow for mining session
     * @param _requester Address of requester
     * @param _releaseDelay Delay before funds can be released (seconds)
     * @param _communityCommission Community commission amount
     * @param _platformFee Platform fee amount
     * @return escrowId ID of created escrow
     */
    function createEscrow(
        address _requester,
        uint256 _releaseDelay,
        uint256 _communityCommission,
        uint256 _platformFee
    )
        external
        payable
        onlyMineHub
        nonReentrant
        returns (uint256 escrowId)
    {
        require(_requester != address(0), "Invalid requester");
        require(msg.value > 0, "No payment provided");
        require(_releaseDelay >= MIN_ESCROW_PERIOD && _releaseDelay <= MAX_ESCROW_PERIOD, "Invalid release delay");
        require(_communityCommission + _platformFee < msg.value, "Fees exceed payment");

        totalEscrows++;
        escrowId = totalEscrows;

        Escrow storage escrow = escrows[escrowId];
        escrow.id = escrowId;
        escrow.requester = _requester;
        escrow.totalAmount = msg.value;
        escrow.communityCommission = _communityCommission;
        escrow.platformFee = _platformFee;
        escrow.createdAt = block.timestamp;
        escrow.releaseAt = block.timestamp + _releaseDelay;
        escrow.isReleased = false;
        escrow.isCancelled = false;

        totalVolume += msg.value;

        emit EscrowCreated(escrowId, _requester, msg.value);

        return escrowId;
    }

    /**
     * @notice Add a lender to an escrow with their allocation
     * @param _escrowId Escrow ID
     * @param _lender Lender address
     * @param _allocation Amount allocated to lender
     */
    function addLenderToEscrow(
        uint256 _escrowId,
        address _lender,
        uint256 _allocation
    )
        external
        onlyMineHub
        escrowExists(_escrowId)
    {
        Escrow storage escrow = escrows[_escrowId];
        require(!escrow.isReleased, "Escrow already released");
        require(!escrow.isCancelled, "Escrow cancelled");
        require(_lender != address(0), "Invalid lender");
        require(_allocation > 0, "Invalid allocation");

        escrow.lenders.push(_lender);
        escrow.lenderAllocations[_lender] = _allocation;

        emit LenderAdded(_escrowId, _lender, _allocation);
    }

    /**
     * @notice Release escrow and distribute payments
     * @param _escrowId Escrow ID
     * @param _communityOwner Community owner address
     */
    function releaseEscrow(
        uint256 _escrowId,
        address _communityOwner
    )
        external
        onlyMineHub
        escrowExists(_escrowId)
        nonReentrant
    {
        Escrow storage escrow = escrows[_escrowId];
        require(!escrow.isReleased, "Already released");
        require(!escrow.isCancelled, "Escrow cancelled");
        require(block.timestamp >= escrow.releaseAt, "Escrow period not ended");

        escrow.isReleased = true;

        // Calculate distribution
        uint256 totalForLenders = escrow.totalAmount - escrow.communityCommission - escrow.platformFee;

        // Distribute to lenders
        for (uint256 i = 0; i < escrow.lenders.length; i++) {
            address lender = escrow.lenders[i];
            uint256 allocation = escrow.lenderAllocations[lender];

            if (allocation > 0) {
                _addToPendingWithdrawal(lender, allocation, _escrowId);
            }
        }

        // Community commission
        if (escrow.communityCommission > 0 && _communityOwner != address(0)) {
            _addToPendingWithdrawal(_communityOwner, escrow.communityCommission, _escrowId);
        }

        // Platform fee goes to owner
        if (escrow.platformFee > 0) {
            _addToPendingWithdrawal(owner(), escrow.platformFee, _escrowId);
        }

        emit EscrowReleased(_escrowId, escrow.totalAmount);
    }

    /**
     * @notice Cancel escrow and refund requester
     * @param _escrowId Escrow ID
     * @param _reason Cancellation reason
     */
    function cancelEscrow(
        uint256 _escrowId,
        string memory _reason
    )
        external
        onlyMineHub
        escrowExists(_escrowId)
        nonReentrant
    {
        Escrow storage escrow = escrows[_escrowId];
        require(!escrow.isReleased, "Already released");
        require(!escrow.isCancelled, "Already cancelled");

        escrow.isCancelled = true;

        // Refund to requester
        uint256 refundAmount = escrow.totalAmount;
        payable(escrow.requester).transfer(refundAmount);

        emit EscrowCancelled(_escrowId, refundAmount);
    }

    /**
     * @notice Add amount to pending withdrawal
     */
    function _addToPendingWithdrawal(
        address _recipient,
        uint256 _amount,
        uint256 _escrowId
    ) internal {
        pendingWithdrawals[_recipient] += _amount;
        totalEarnings[_recipient] += _amount;

        payoutHistory[_recipient].push(Payout({
            recipient: _recipient,
            amount: _amount,
            paidAt: block.timestamp,
            escrowId: _escrowId
        }));

        totalPayouts++;

        emit PaymentDistributed(_escrowId, _recipient, _amount);
    }

    // ============ Withdrawal Functions ============

    /**
     * @notice Withdraw pending earnings
     */
    function withdraw() external nonReentrant {
        uint256 amount = pendingWithdrawals[msg.sender];
        require(amount > 0, "No pending withdrawals");

        pendingWithdrawals[msg.sender] = 0;

        payable(msg.sender).transfer(amount);

        emit WithdrawalProcessed(msg.sender, amount);
    }

    /**
     * @notice Withdraw specific amount
     * @param _amount Amount to withdraw
     */
    function withdrawAmount(uint256 _amount) external nonReentrant {
        require(_amount > 0, "Invalid amount");
        require(pendingWithdrawals[msg.sender] >= _amount, "Insufficient balance");

        pendingWithdrawals[msg.sender] -= _amount;

        payable(msg.sender).transfer(_amount);

        emit WithdrawalProcessed(msg.sender, _amount);
    }

    // ============ View Functions ============

    /**
     * @notice Get escrow details
     * @param _escrowId Escrow ID
     */
    function getEscrow(uint256 _escrowId)
        external
        view
        escrowExists(_escrowId)
        returns (
            address requester,
            uint256 totalAmount,
            uint256 communityCommission,
            uint256 platformFee,
            uint256 createdAt,
            uint256 releaseAt,
            bool isReleased,
            bool isCancelled
        )
    {
        Escrow storage escrow = escrows[_escrowId];
        return (
            escrow.requester,
            escrow.totalAmount,
            escrow.communityCommission,
            escrow.platformFee,
            escrow.createdAt,
            escrow.releaseAt,
            escrow.isReleased,
            escrow.isCancelled
        );
    }

    /**
     * @notice Get lenders for an escrow
     * @param _escrowId Escrow ID
     */
    function getEscrowLenders(uint256 _escrowId)
        external
        view
        escrowExists(_escrowId)
        returns (address[] memory)
    {
        return escrows[_escrowId].lenders;
    }

    /**
     * @notice Get lender allocation
     * @param _escrowId Escrow ID
     * @param _lender Lender address
     */
    function getLenderAllocation(uint256 _escrowId, address _lender)
        external
        view
        escrowExists(_escrowId)
        returns (uint256)
    {
        return escrows[_escrowId].lenderAllocations[_lender];
    }

    /**
     * @notice Get pending withdrawal amount
     * @param _address Address to check
     */
    function getPendingWithdrawal(address _address) external view returns (uint256) {
        return pendingWithdrawals[_address];
    }

    /**
     * @notice Get payout history
     * @param _address Address to check
     */
    function getPayoutHistory(address _address) external view returns (Payout[] memory) {
        return payoutHistory[_address];
    }

    /**
     * @notice Get platform statistics
     */
    function getStats() external view returns (
        uint256 _totalEscrows,
        uint256 _totalPayouts,
        uint256 _totalVolume
    ) {
        return (totalEscrows, totalPayouts, totalVolume);
    }

    // ============ Admin Functions ============

    /**
     * @notice Update MineHub contract address
     * @param _newAddress New contract address
     */
    function setMineHubContract(address _newAddress) external onlyOwner {
        require(_newAddress != address(0), "Invalid address");
        mineHubContract = _newAddress;
    }

    /**
     * @notice Emergency withdrawal (only owner)
     */
    function emergencyWithdraw() external onlyOwner {
        payable(owner()).transfer(address(this).balance);
    }

    // ============ Receive Function ============

    receive() external payable {}
}
