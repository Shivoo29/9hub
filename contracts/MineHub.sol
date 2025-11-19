// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/security/ReentrancyGuard.sol";
import "@openzeppelin/contracts/security/Pausable.sol";

/**
 * @title MineHub Main Contract
 * @notice Core contract for MineHub decentralized mining platform
 * @dev Handles user registration, community management, and platform fees
 */
contract MineHub is Ownable, ReentrancyGuard, Pausable {

    // ============ State Variables ============

    /// @notice Platform fee percentage (in basis points, 100 = 1%)
    uint256 public platformFeeRate = 250; // 2.5%

    /// @notice Treasury address for platform fees
    address public treasury;

    /// @notice Minimum reputation score to create a community
    uint256 public minReputationForCommunity = 100;

    // ============ Structs ============

    struct User {
        address wallet;
        string username;
        uint256 reputation;
        uint256 totalEarnings;
        uint256 totalMined;
        uint256 joinedAt;
        bool isActive;
        bool isVerified;
    }

    struct Community {
        uint256 id;
        address owner;
        string name;
        string description;
        string cryptocurrency;
        uint256 commissionRate; // In basis points
        uint256 memberCount;
        uint256 totalMined;
        uint256 createdAt;
        bool isActive;
    }

    struct MiningSession {
        uint256 id;
        address requester;
        uint256 communityId;
        address[] lenders;
        uint256 requestedHashrate;
        uint256 durationMinutes;
        uint256 totalCost;
        uint256 startTime;
        uint256 endTime;
        bool isActive;
        bool isCompleted;
    }

    // ============ Mappings ============

    /// @notice User address => User struct
    mapping(address => User) public users;

    /// @notice Community ID => Community struct
    mapping(uint256 => Community) public communities;

    /// @notice Mining session ID => MiningSession struct
    mapping(uint256 => MiningSession) public miningSessions;

    /// @notice User address => array of community IDs they've joined
    mapping(address => uint256[]) public userCommunities;

    /// @notice Community ID => array of member addresses
    mapping(uint256 => address[]) public communityMembers;

    /// @notice User address => total active mining sessions
    mapping(address => uint256) public activeSessionCount;

    // ============ Counters ============

    uint256 public totalUsers;
    uint256 public totalCommunities;
    uint256 public totalMiningSessions;

    // ============ Events ============

    event UserRegistered(address indexed user, string username, uint256 timestamp);
    event UserVerified(address indexed user, uint256 timestamp);
    event CommunityCreated(uint256 indexed communityId, address indexed owner, string name);
    event CommunityJoined(uint256 indexed communityId, address indexed member);
    event CommunityLeft(uint256 indexed communityId, address indexed member);
    event MiningSessionStarted(uint256 indexed sessionId, address indexed requester, uint256 communityId);
    event MiningSessionCompleted(uint256 indexed sessionId, uint256 totalMined);
    event PlatformFeeCollected(uint256 amount, uint256 timestamp);
    event ReputationUpdated(address indexed user, uint256 newReputation);
    event TreasuryUpdated(address indexed oldTreasury, address indexed newTreasury);

    // ============ Modifiers ============

    modifier onlyRegistered() {
        require(users[msg.sender].isActive, "User not registered");
        _;
    }

    modifier onlyVerified() {
        require(users[msg.sender].isVerified, "User not verified");
        _;
    }

    modifier communityExists(uint256 _communityId) {
        require(_communityId > 0 && _communityId <= totalCommunities, "Community does not exist");
        _;
    }

    modifier onlyCommunityOwner(uint256 _communityId) {
        require(communities[_communityId].owner == msg.sender, "Not community owner");
        _;
    }

    // ============ Constructor ============

    constructor(address _treasury) {
        require(_treasury != address(0), "Invalid treasury address");
        treasury = _treasury;
    }

    // ============ User Functions ============

    /**
     * @notice Register a new user
     * @param _username Username for the user
     */
    function registerUser(string memory _username) external {
        require(!users[msg.sender].isActive, "User already registered");
        require(bytes(_username).length >= 3 && bytes(_username).length <= 20, "Invalid username length");

        users[msg.sender] = User({
            wallet: msg.sender,
            username: _username,
            reputation: 100, // Starting reputation
            totalEarnings: 0,
            totalMined: 0,
            joinedAt: block.timestamp,
            isActive: true,
            isVerified: false
        });

        totalUsers++;

        emit UserRegistered(msg.sender, _username, block.timestamp);
    }

    /**
     * @notice Verify a user (only owner)
     * @param _user Address of user to verify
     */
    function verifyUser(address _user) external onlyOwner {
        require(users[_user].isActive, "User not registered");
        require(!users[_user].isVerified, "User already verified");

        users[_user].isVerified = true;
        users[_user].reputation += 50; // Bonus for verification

        emit UserVerified(_user, block.timestamp);
        emit ReputationUpdated(_user, users[_user].reputation);
    }

    /**
     * @notice Get user details
     * @param _user Address of user
     * @return User struct
     */
    function getUser(address _user) external view returns (User memory) {
        return users[_user];
    }

    // ============ Community Functions ============

    /**
     * @notice Create a new community
     * @param _name Community name
     * @param _description Community description
     * @param _cryptocurrency Cryptocurrency to mine
     * @param _commissionRate Commission rate in basis points
     */
    function createCommunity(
        string memory _name,
        string memory _description,
        string memory _cryptocurrency,
        uint256 _commissionRate
    ) external onlyRegistered onlyVerified {
        require(users[msg.sender].reputation >= minReputationForCommunity, "Insufficient reputation");
        require(bytes(_name).length >= 3 && bytes(_name).length <= 50, "Invalid name length");
        require(_commissionRate <= 1000, "Commission rate too high (max 10%)");

        totalCommunities++;

        communities[totalCommunities] = Community({
            id: totalCommunities,
            owner: msg.sender,
            name: _name,
            description: _description,
            cryptocurrency: _cryptocurrency,
            commissionRate: _commissionRate,
            memberCount: 1,
            totalMined: 0,
            createdAt: block.timestamp,
            isActive: true
        });

        // Add creator as first member
        communityMembers[totalCommunities].push(msg.sender);
        userCommunities[msg.sender].push(totalCommunities);

        emit CommunityCreated(totalCommunities, msg.sender, _name);
    }

    /**
     * @notice Join a community
     * @param _communityId ID of community to join
     */
    function joinCommunity(uint256 _communityId)
        external
        onlyRegistered
        communityExists(_communityId)
    {
        require(communities[_communityId].isActive, "Community not active");
        require(!isMemberOfCommunity(_communityId, msg.sender), "Already a member");

        communityMembers[_communityId].push(msg.sender);
        userCommunities[msg.sender].push(_communityId);
        communities[_communityId].memberCount++;

        emit CommunityJoined(_communityId, msg.sender);
    }

    /**
     * @notice Leave a community
     * @param _communityId ID of community to leave
     */
    function leaveCommunity(uint256 _communityId)
        external
        onlyRegistered
        communityExists(_communityId)
    {
        require(isMemberOfCommunity(_communityId, msg.sender), "Not a member");
        require(communities[_communityId].owner != msg.sender, "Owner cannot leave");

        // Remove from community members
        _removeFromArray(communityMembers[_communityId], msg.sender);

        // Remove from user communities
        _removeFromUserCommunities(msg.sender, _communityId);

        communities[_communityId].memberCount--;

        emit CommunityLeft(_communityId, msg.sender);
    }

    /**
     * @notice Check if user is member of community
     * @param _communityId Community ID
     * @param _user User address
     * @return bool True if member
     */
    function isMemberOfCommunity(uint256 _communityId, address _user)
        public
        view
        returns (bool)
    {
        address[] memory members = communityMembers[_communityId];
        for (uint256 i = 0; i < members.length; i++) {
            if (members[i] == _user) {
                return true;
            }
        }
        return false;
    }

    /**
     * @notice Get community details
     * @param _communityId Community ID
     * @return Community struct
     */
    function getCommunity(uint256 _communityId)
        external
        view
        communityExists(_communityId)
        returns (Community memory)
    {
        return communities[_communityId];
    }

    /**
     * @notice Get community members
     * @param _communityId Community ID
     * @return Array of member addresses
     */
    function getCommunityMembers(uint256 _communityId)
        external
        view
        communityExists(_communityId)
        returns (address[] memory)
    {
        return communityMembers[_communityId];
    }

    // ============ Mining Session Functions ============

    /**
     * @notice Start a mining session
     * @param _communityId Community to mine with
     * @param _requestedHashrate Requested hashrate in H/s
     * @param _durationMinutes Duration in minutes
     */
    function startMiningSession(
        uint256 _communityId,
        uint256 _requestedHashrate,
        uint256 _durationMinutes
    )
        external
        payable
        onlyRegistered
        communityExists(_communityId)
        nonReentrant
        whenNotPaused
    {
        require(isMemberOfCommunity(_communityId, msg.sender), "Not a community member");
        require(_requestedHashrate > 0, "Invalid hashrate");
        require(_durationMinutes >= 60 && _durationMinutes <= 43200, "Duration must be 1h-30d");
        require(msg.value > 0, "Payment required");

        totalMiningSessions++;

        miningSessions[totalMiningSessions] = MiningSession({
            id: totalMiningSessions,
            requester: msg.sender,
            communityId: _communityId,
            lenders: new address[](0),
            requestedHashrate: _requestedHashrate,
            durationMinutes: _durationMinutes,
            totalCost: msg.value,
            startTime: block.timestamp,
            endTime: block.timestamp + (_durationMinutes * 60),
            isActive: true,
            isCompleted: false
        });

        activeSessionCount[msg.sender]++;

        emit MiningSessionStarted(totalMiningSessions, msg.sender, _communityId);
    }

    /**
     * @notice Complete a mining session and distribute earnings
     * @param _sessionId Session ID
     * @param _totalMined Total amount mined in wei
     */
    function completeMiningSession(uint256 _sessionId, uint256 _totalMined)
        external
        onlyOwner
        nonReentrant
    {
        MiningSession storage session = miningSessions[_sessionId];
        require(session.isActive, "Session not active");
        require(!session.isCompleted, "Session already completed");

        session.isActive = false;
        session.isCompleted = true;

        // Update community stats
        communities[session.communityId].totalMined += _totalMined;

        // Update user stats
        users[session.requester].totalMined += _totalMined;

        activeSessionCount[session.requester]--;

        // Calculate and collect platform fee
        uint256 platformFee = (session.totalCost * platformFeeRate) / 10000;

        if (platformFee > 0) {
            payable(treasury).transfer(platformFee);
            emit PlatformFeeCollected(platformFee, block.timestamp);
        }

        emit MiningSessionCompleted(_sessionId, _totalMined);
    }

    // ============ Admin Functions ============

    /**
     * @notice Update platform fee rate
     * @param _newRate New fee rate in basis points
     */
    function setPlatformFeeRate(uint256 _newRate) external onlyOwner {
        require(_newRate <= 1000, "Fee too high (max 10%)");
        platformFeeRate = _newRate;
    }

    /**
     * @notice Update treasury address
     * @param _newTreasury New treasury address
     */
    function setTreasury(address _newTreasury) external onlyOwner {
        require(_newTreasury != address(0), "Invalid address");
        address oldTreasury = treasury;
        treasury = _newTreasury;
        emit TreasuryUpdated(oldTreasury, _newTreasury);
    }

    /**
     * @notice Update minimum reputation for community creation
     * @param _minReputation New minimum reputation
     */
    function setMinReputationForCommunity(uint256 _minReputation) external onlyOwner {
        minReputationForCommunity = _minReputation;
    }

    /**
     * @notice Pause contract
     */
    function pause() external onlyOwner {
        _pause();
    }

    /**
     * @notice Unpause contract
     */
    function unpause() external onlyOwner {
        _unpause();
    }

    // ============ Internal Helper Functions ============

    /**
     * @notice Remove address from array
     */
    function _removeFromArray(address[] storage array, address element) internal {
        for (uint256 i = 0; i < array.length; i++) {
            if (array[i] == element) {
                array[i] = array[array.length - 1];
                array.pop();
                break;
            }
        }
    }

    /**
     * @notice Remove community ID from user's communities
     */
    function _removeFromUserCommunities(address user, uint256 communityId) internal {
        uint256[] storage userComms = userCommunities[user];
        for (uint256 i = 0; i < userComms.length; i++) {
            if (userComms[i] == communityId) {
                userComms[i] = userComms[userComms.length - 1];
                userComms.pop();
                break;
            }
        }
    }

    // ============ View Functions ============

    /**
     * @notice Get platform statistics
     */
    function getPlatformStats() external view returns (
        uint256 _totalUsers,
        uint256 _totalCommunities,
        uint256 _totalMiningSessions,
        uint256 _platformFeeRate
    ) {
        return (totalUsers, totalCommunities, totalMiningSessions, platformFeeRate);
    }

    /**
     * @notice Get user's communities
     * @param _user User address
     */
    function getUserCommunities(address _user) external view returns (uint256[] memory) {
        return userCommunities[_user];
    }
}
