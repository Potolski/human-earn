// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

/**
 * @title HumanEarn
 * @notice Micro-task marketplace where companies post opinion tasks and verified humans earn rewards
 * @dev Integrates with World ID for sybil-resistance and World Chain for zero-gas payments
 */
contract HumanEarn is Ownable, ReentrancyGuard {
    using SafeERC20 for IERC20;

    // ============ Structs ============

    struct Task {
        uint256 id;
        address creator;
        string title;
        string description;
        string[] questions;
        string[] mediaUrls; // IPFS or other URLs
        address paymentToken; // USDC, WORC, etc.
        uint256 payoutPerResponse;
        uint256 totalPool;
        uint256 remainingPool;
        uint256 maxResponses;
        uint256 currentResponses;
        bool isActive;
        uint256 createdAt;
        uint256 expiresAt;
    }

    struct Response {
        uint256 taskId;
        address responder;
        string worldIdHash; // Hash of World ID nullifier to prevent duplicates
        uint256 timestamp;
        bool isPaid;
    }

    // ============ State Variables ============

    uint256 public taskCounter;
    uint256 public platformFeePercentage = 250; // 2.5% (basis points)
    uint256 public constant FEE_DENOMINATOR = 10000;
    
    mapping(uint256 => Task) public tasks;
    mapping(uint256 => mapping(address => bool)) public hasResponded;
    mapping(uint256 => mapping(string => bool)) public worldIdUsedForTask; // taskId => worldIdHash => used
    mapping(address => uint256) public userEarnings;
    
    Response[] public responses;
    
    uint256 public totalPlatformFees;
    address public feeCollector;

    // ============ Events ============

    event TaskCreated(
        uint256 indexed taskId,
        address indexed creator,
        string title,
        uint256 totalPool,
        uint256 payoutPerResponse,
        uint256 maxResponses
    );

    event TaskCompleted(
        uint256 indexed taskId,
        address indexed responder,
        string worldIdHash,
        uint256 payout
    );

    event TaskCancelled(uint256 indexed taskId, uint256 refundAmount);
    
    event TaskFunded(uint256 indexed taskId, uint256 amount);
    
    event PaymentProcessed(
        uint256 indexed taskId,
        address indexed responder,
        uint256 amount,
        uint256 platformFee
    );

    event PlatformFeeUpdated(uint256 newFeePercentage);
    
    event FeesWithdrawn(address indexed collector, uint256 amount);

    // ============ Errors ============

    error TaskNotFound();
    error TaskNotActive();
    error TaskExpired();
    error InsufficientPool();
    error AlreadyResponded();
    error WorldIdAlreadyUsed();
    error InvalidPayoutAmount();
    error InvalidTaskDuration();
    error InvalidFeePercentage();
    error Unauthorized();

    // ============ Constructor ============

    constructor(address _feeCollector) Ownable(msg.sender) {
        feeCollector = _feeCollector;
    }

    // ============ External Functions ============

    /**
     * @notice Create a new task with funding
     * @param title Task title
     * @param description Task description
     * @param questions Array of questions (1-3 recommended)
     * @param mediaUrls Array of media URLs (images, videos, etc.)
     * @param paymentToken Address of ERC20 token for payment
     * @param payoutPerResponse Amount to pay each responder
     * @param maxResponses Maximum number of responses desired
     * @param durationInDays How long the task should be active
     */
    function createTask(
        string memory title,
        string memory description,
        string[] memory questions,
        string[] memory mediaUrls,
        address paymentToken,
        uint256 payoutPerResponse,
        uint256 maxResponses,
        uint256 durationInDays
    ) external nonReentrant returns (uint256) {
        if (payoutPerResponse == 0) revert InvalidPayoutAmount();
        if (maxResponses == 0) revert InvalidPayoutAmount();
        if (durationInDays == 0 || durationInDays > 365) revert InvalidTaskDuration();

        uint256 totalRequired = payoutPerResponse * maxResponses;
        
        // Transfer tokens from creator to contract
        IERC20(paymentToken).safeTransferFrom(msg.sender, address(this), totalRequired);

        taskCounter++;
        uint256 taskId = taskCounter;

        tasks[taskId] = Task({
            id: taskId,
            creator: msg.sender,
            title: title,
            description: description,
            questions: questions,
            mediaUrls: mediaUrls,
            paymentToken: paymentToken,
            payoutPerResponse: payoutPerResponse,
            totalPool: totalRequired,
            remainingPool: totalRequired,
            maxResponses: maxResponses,
            currentResponses: 0,
            isActive: true,
            createdAt: block.timestamp,
            expiresAt: block.timestamp + (durationInDays * 1 days)
        });

        emit TaskCreated(taskId, msg.sender, title, totalRequired, payoutPerResponse, maxResponses);

        return taskId;
    }

    /**
     * @notice Process a task completion and pay the responder
     * @dev Should be called by backend after validating World ID and response
     * @param taskId ID of the task
     * @param responder Address of the responder
     * @param worldIdHash Hash of World ID nullifier (unique per person per task)
     */
    function completeTask(
        uint256 taskId,
        address responder,
        string memory worldIdHash
    ) external onlyOwner nonReentrant {
        Task storage task = tasks[taskId];

        if (task.id == 0) revert TaskNotFound();
        if (!task.isActive) revert TaskNotActive();
        if (block.timestamp > task.expiresAt) revert TaskExpired();
        if (task.remainingPool < task.payoutPerResponse) revert InsufficientPool();
        if (hasResponded[taskId][responder]) revert AlreadyResponded();
        if (worldIdUsedForTask[taskId][worldIdHash]) revert WorldIdAlreadyUsed();

        // Mark as responded
        hasResponded[taskId][responder] = true;
        worldIdUsedForTask[taskId][worldIdHash] = true;

        // Calculate platform fee
        uint256 platformFee = (task.payoutPerResponse * platformFeePercentage) / FEE_DENOMINATOR;
        uint256 responderPayout = task.payoutPerResponse - platformFee;

        // Update task state
        task.currentResponses++;
        task.remainingPool -= task.payoutPerResponse;

        // If max responses reached or pool empty, deactivate task
        if (task.currentResponses >= task.maxResponses || task.remainingPool < task.payoutPerResponse) {
            task.isActive = false;
        }

        // Record response
        responses.push(Response({
            taskId: taskId,
            responder: responder,
            worldIdHash: worldIdHash,
            timestamp: block.timestamp,
            isPaid: true
        }));

        // Update earnings
        userEarnings[responder] += responderPayout;
        totalPlatformFees += platformFee;

        // Transfer payment to responder
        IERC20(task.paymentToken).safeTransfer(responder, responderPayout);

        emit TaskCompleted(taskId, responder, worldIdHash, responderPayout);
        emit PaymentProcessed(taskId, responder, responderPayout, platformFee);
    }

    /**
     * @notice Cancel a task and refund remaining pool to creator
     * @param taskId ID of the task to cancel
     */
    function cancelTask(uint256 taskId) external nonReentrant {
        Task storage task = tasks[taskId];

        if (task.id == 0) revert TaskNotFound();
        if (msg.sender != task.creator) revert Unauthorized();
        if (!task.isActive) revert TaskNotActive();

        task.isActive = false;
        uint256 refundAmount = task.remainingPool;
        task.remainingPool = 0;

        // Refund remaining pool to creator
        if (refundAmount > 0) {
            IERC20(task.paymentToken).safeTransfer(task.creator, refundAmount);
        }

        emit TaskCancelled(taskId, refundAmount);
    }

    /**
     * @notice Add more funds to an existing task
     * @param taskId ID of the task
     * @param additionalAmount Amount to add
     */
    function fundTask(uint256 taskId, uint256 additionalAmount) external nonReentrant {
        Task storage task = tasks[taskId];

        if (task.id == 0) revert TaskNotFound();
        if (msg.sender != task.creator) revert Unauthorized();

        IERC20(task.paymentToken).safeTransferFrom(msg.sender, address(this), additionalAmount);

        task.totalPool += additionalAmount;
        task.remainingPool += additionalAmount;
        
        // Reactivate if was deactivated due to insufficient funds
        if (!task.isActive && block.timestamp <= task.expiresAt) {
            task.isActive = true;
        }

        emit TaskFunded(taskId, additionalAmount);
    }

    // ============ View Functions ============

    function getTask(uint256 taskId) external view returns (Task memory) {
        return tasks[taskId];
    }

    function getTaskQuestions(uint256 taskId) external view returns (string[] memory) {
        return tasks[taskId].questions;
    }

    function getTaskMedia(uint256 taskId) external view returns (string[] memory) {
        return tasks[taskId].mediaUrls;
    }

    function getUserEarnings(address user) external view returns (uint256) {
        return userEarnings[user];
    }

    function hasUserResponded(uint256 taskId, address user) external view returns (bool) {
        return hasResponded[taskId][user];
    }

    function isWorldIdUsed(uint256 taskId, string memory worldIdHash) external view returns (bool) {
        return worldIdUsedForTask[taskId][worldIdHash];
    }

    function getActiveTasksCount() external view returns (uint256) {
        uint256 count = 0;
        for (uint256 i = 1; i <= taskCounter; i++) {
            if (tasks[i].isActive && block.timestamp <= tasks[i].expiresAt) {
                count++;
            }
        }
        return count;
    }

    // ============ Admin Functions ============

    function setPlatformFee(uint256 newFeePercentage) external onlyOwner {
        if (newFeePercentage > 1000) revert InvalidFeePercentage(); // Max 10%
        platformFeePercentage = newFeePercentage;
        emit PlatformFeeUpdated(newFeePercentage);
    }

    function setFeeCollector(address newCollector) external onlyOwner {
        feeCollector = newCollector;
    }

    function withdrawPlatformFees(address token) external onlyOwner {
        uint256 balance = IERC20(token).balanceOf(address(this));
        if (balance > 0) {
            IERC20(token).safeTransfer(feeCollector, balance);
            emit FeesWithdrawn(feeCollector, balance);
        }
    }

    function emergencyWithdraw(address token, uint256 amount) external onlyOwner {
        IERC20(token).safeTransfer(owner(), amount);
    }
}

