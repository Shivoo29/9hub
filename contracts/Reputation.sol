// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/access/Ownable.sol";

/**
 * @title Reputation Contract
 * @notice Manages user reputation scores, ratings, and badges
 * @dev Integrates with MineHub main contract
 */
contract Reputation is Ownable {

    // ============ State Variables ============

    address public mineHubContract;

    // ============ Structs ============

    struct ReputationScore {
        uint256 score;
        uint256 positiveRatings;
        uint256 negativeRatings;
        uint256 totalRatings;
        uint256 lastUpdated;
    }

    struct Rating {
        address rater;
        address ratee;
        uint8 stars; // 1-5
        string comment;
        uint256 timestamp;
        bool isPositive;
    }

    struct Badge {
        string name;
        string description;
        string imageUrl;
        uint256 requiredScore;
        uint256 earnedAt;
    }

    // ============ Mappings ============

    mapping(address => ReputationScore) public reputationScores;
    mapping(address => Rating[]) public receivedRatings;
    mapping(address => Rating[]) public givenRatings;
    mapping(address => mapping(address => bool)) public hasRated; // rater => ratee => hasRated
    mapping(address => Badge[]) public userBadges;
    mapping(uint256 => Badge) public availableBadges;

    // ============ Arrays ============

    uint256 public totalBadges;

    // ============ Constants ============

    uint256 public constant INITIAL_REPUTATION = 100;
    uint256 public constant MAX_REPUTATION = 10000;
    uint256 public constant RATING_WEIGHT = 10;
    uint256 public constant DECAY_RATE = 1; // 1 point per month
    uint256 public constant DECAY_PERIOD = 30 days;

    // ============ Events ============

    event ReputationUpdated(address indexed user, uint256 newScore, int256 change);
    event RatingGiven(address indexed rater, address indexed ratee, uint8 stars, bool isPositive);
    event BadgeEarned(address indexed user, uint256 indexed badgeId, string badgeName);
    event BadgeCreated(uint256 indexed badgeId, string name, uint256 requiredScore);

    // ============ Modifiers ============

    modifier onlyMineHub() {
        require(msg.sender == mineHubContract || msg.sender == owner(), "Only MineHub or owner");
        _;
    }

    // ============ Constructor ============

    constructor(address _mineHubContract) {
        require(_mineHubContract != address(0), "Invalid MineHub address");
        mineHubContract = _mineHubContract;

        // Create initial badges
        _createInitialBadges();
    }

    // ============ Reputation Functions ============

    /**
     * @notice Initialize reputation for new user
     * @param _user User address
     */
    function initializeReputation(address _user) external onlyMineHub {
        require(reputationScores[_user].score == 0, "Already initialized");

        reputationScores[_user] = ReputationScore({
            score: INITIAL_REPUTATION,
            positiveRatings: 0,
            negativeRatings: 0,
            totalRatings: 0,
            lastUpdated: block.timestamp
        });

        emit ReputationUpdated(_user, INITIAL_REPUTATION, int256(INITIAL_REPUTATION));
    }

    /**
     * @notice Rate another user
     * @param _ratee User to rate
     * @param _stars Star rating (1-5)
     * @param _comment Optional comment
     */
    function rateUser(
        address _ratee,
        uint8 _stars,
        string memory _comment
    ) external {
        require(_ratee != address(0), "Invalid address");
        require(_ratee != msg.sender, "Cannot rate yourself");
        require(_stars >= 1 && _stars <= 5, "Stars must be 1-5");
        require(!hasRated[msg.sender][_ratee], "Already rated this user");
        require(reputationScores[msg.sender].score >= 50, "Insufficient reputation to rate");

        bool isPositive = _stars >= 3;

        Rating memory rating = Rating({
            rater: msg.sender,
            ratee: _ratee,
            stars: _stars,
            comment: _comment,
            timestamp: block.timestamp,
            isPositive: isPositive
        });

        receivedRatings[_ratee].push(rating);
        givenRatings[msg.sender].push(rating);
        hasRated[msg.sender][_ratee] = true;

        // Update reputation
        _updateReputationFromRating(_ratee, _stars, isPositive);

        emit RatingGiven(msg.sender, _ratee, _stars, isPositive);
    }

    /**
     * @notice Update reputation score based on rating
     */
    function _updateReputationFromRating(
        address _user,
        uint8 _stars,
        bool _isPositive
    ) internal {
        ReputationScore storage score = reputationScores[_user];

        int256 change = int256(uint256(_stars)) * int256(RATING_WEIGHT);

        if (!_isPositive) {
            change = -change;
            score.negativeRatings++;
        } else {
            score.positiveRatings++;
        }

        score.totalRatings++;

        // Apply change
        uint256 newScore = _applyReputationChange(score.score, change);
        score.score = newScore;
        score.lastUpdated = block.timestamp;

        // Check for new badges
        _checkAndAwardBadges(_user, newScore);

        emit ReputationUpdated(_user, newScore, change);
    }

    /**
     * @notice Apply reputation change with bounds checking
     */
    function _applyReputationChange(uint256 _currentScore, int256 _change)
        internal
        pure
        returns (uint256)
    {
        if (_change >= 0) {
            uint256 newScore = _currentScore + uint256(_change);
            return newScore > MAX_REPUTATION ? MAX_REPUTATION : newScore;
        } else {
            uint256 decrease = uint256(-_change);
            return _currentScore > decrease ? _currentScore - decrease : 0;
        }
    }

    /**
     * @notice Adjust reputation (admin only)
     * @param _user User address
     * @param _change Amount to change (can be negative)
     * @param _reason Reason for adjustment
     */
    function adjustReputation(
        address _user,
        int256 _change,
        string memory _reason
    ) external onlyOwner {
        ReputationScore storage score = reputationScores[_user];

        uint256 newScore = _applyReputationChange(score.score, _change);
        score.score = newScore;
        score.lastUpdated = block.timestamp;

        _checkAndAwardBadges(_user, newScore);

        emit ReputationUpdated(_user, newScore, _change);
    }

    /**
     * @notice Apply time-based reputation decay
     * @param _user User address
     */
    function applyDecay(address _user) external {
        ReputationScore storage score = reputationScores[_user];

        uint256 timeSinceUpdate = block.timestamp - score.lastUpdated;
        uint256 decayPeriods = timeSinceUpdate / DECAY_PERIOD;

        if (decayPeriods > 0) {
            uint256 decayAmount = decayPeriods * DECAY_RATE;
            uint256 newScore = score.score > decayAmount ? score.score - decayAmount : 0;

            score.score = newScore;
            score.lastUpdated = block.timestamp;

            emit ReputationUpdated(_user, newScore, -int256(decayAmount));
        }
    }

    // ============ Badge Functions ============

    /**
     * @notice Create initial badges
     */
    function _createInitialBadges() internal {
        _createBadge("Rookie Miner", "Started your mining journey", "", 100);
        _createBadge("Bronze Miner", "Reached 500 reputation", "", 500);
        _createBadge("Silver Miner", "Reached 1000 reputation", "", 1000);
        _createBadge("Gold Miner", "Reached 2500 reputation", "", 2500);
        _createBadge("Platinum Miner", "Reached 5000 reputation", "", 5000);
        _createBadge("Diamond Miner", "Reached 7500 reputation", "", 7500);
        _createBadge("Elite Miner", "Reached maximum reputation", "", 10000);
        _createBadge("Community Leader", "Created a successful community", "", 1500);
        _createBadge("Trusted Lender", "100+ successful lending sessions", "", 2000);
        _createBadge("Power User", "1000+ hours of mining", "", 3000);
    }

    /**
     * @notice Create a new badge
     */
    function _createBadge(
        string memory _name,
        string memory _description,
        string memory _imageUrl,
        uint256 _requiredScore
    ) internal {
        totalBadges++;

        availableBadges[totalBadges] = Badge({
            name: _name,
            description: _description,
            imageUrl: _imageUrl,
            requiredScore: _requiredScore,
            earnedAt: 0
        });

        emit BadgeCreated(totalBadges, _name, _requiredScore);
    }

    /**
     * @notice Create a new badge (admin only)
     */
    function createBadge(
        string memory _name,
        string memory _description,
        string memory _imageUrl,
        uint256 _requiredScore
    ) external onlyOwner {
        _createBadge(_name, _description, _imageUrl, _requiredScore);
    }

    /**
     * @notice Check and award badges based on reputation
     */
    function _checkAndAwardBadges(address _user, uint256 _score) internal {
        for (uint256 i = 1; i <= totalBadges; i++) {
            Badge memory badge = availableBadges[i];

            if (_score >= badge.requiredScore && !_hasBadge(_user, i)) {
                _awardBadge(_user, i);
            }
        }
    }

    /**
     * @notice Award a badge to a user
     */
    function _awardBadge(address _user, uint256 _badgeId) internal {
        Badge memory badge = availableBadges[_badgeId];
        badge.earnedAt = block.timestamp;

        userBadges[_user].push(badge);

        emit BadgeEarned(_user, _badgeId, badge.name);
    }

    /**
     * @notice Check if user has a badge
     */
    function _hasBadge(address _user, uint256 _badgeId) internal view returns (bool) {
        Badge[] memory badges = userBadges[_user];

        for (uint256 i = 0; i < badges.length; i++) {
            if (keccak256(bytes(badges[i].name)) == keccak256(bytes(availableBadges[_badgeId].name))) {
                return true;
            }
        }

        return false;
    }

    // ============ View Functions ============

    /**
     * @notice Get reputation score
     * @param _user User address
     */
    function getReputation(address _user) external view returns (ReputationScore memory) {
        return reputationScores[_user];
    }

    /**
     * @notice Get received ratings
     * @param _user User address
     */
    function getReceivedRatings(address _user) external view returns (Rating[] memory) {
        return receivedRatings[_user];
    }

    /**
     * @notice Get given ratings
     * @param _user User address
     */
    function getGivenRatings(address _user) external view returns (Rating[] memory) {
        return givenRatings[_user];
    }

    /**
     * @notice Get user badges
     * @param _user User address
     */
    function getUserBadges(address _user) external view returns (Badge[] memory) {
        return userBadges[_user];
    }

    /**
     * @notice Get available badge
     * @param _badgeId Badge ID
     */
    function getBadge(uint256 _badgeId) external view returns (Badge memory) {
        return availableBadges[_badgeId];
    }

    /**
     * @notice Get all available badges
     */
    function getAllBadges() external view returns (Badge[] memory) {
        Badge[] memory badges = new Badge[](totalBadges);

        for (uint256 i = 1; i <= totalBadges; i++) {
            badges[i - 1] = availableBadges[i];
        }

        return badges;
    }

    /**
     * @notice Calculate reputation rank
     * @param _user User address
     */
    function getReputationRank(address _user) external view returns (string memory) {
        uint256 score = reputationScores[_user].score;

        if (score >= 10000) return "Elite";
        if (score >= 7500) return "Diamond";
        if (score >= 5000) return "Platinum";
        if (score >= 2500) return "Gold";
        if (score >= 1000) return "Silver";
        if (score >= 500) return "Bronze";
        return "Rookie";
    }

    // ============ Admin Functions ============

    /**
     * @notice Update MineHub contract address
     */
    function setMineHubContract(address _newAddress) external onlyOwner {
        require(_newAddress != address(0), "Invalid address");
        mineHubContract = _newAddress;
    }
}
