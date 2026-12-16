// SPDX-License-Identifier: MIT
pragma solidity ^0.8.27;

import {FHE, ebool, euint64, externalEuint64} from "@fhevm/solidity/lib/FHE.sol";
import {ZamaBscConfig} from "@fhevm/solidity/config/ZamaConfig.sol";
import {IERC7984} from "@openzeppelin/confidential-contracts/interfaces/IERC7984.sol";
import {ReentrancyGuardTransient} from "@openzeppelin/contracts/utils/ReentrancyGuardTransient.sol";

/**
 * @title  WeepConfidentialPay
 * @notice Confidential group payouts for teams: pay several people at once in an ERC-7984 confidential token
 *         (cUSDC on BNB Smart Chain) without putting anyone's amount on the public chain.
 *
 * What is encrypted (FHE, Zama Protocol): every amount, each payer's treasury balance, the payer's budget and
 * reserve, each payout's total and whether it passed the payer's policy.
 * What is public: who paid whom (addresses), how many people, and when. The token's own ConfidentialTransfer
 * events also show sender and recipient, never the amount.
 *
 * Shares are worked out in the payer's browser (exact to the cent: Weep's allocation never loses a unit to
 * rounding) and encrypted there before they leave the device. Splitting by encrypted percentages on-chain was
 * measured and rejected: each encrypted-by-encrypted multiply-divide sits on one long dependent chain, and two people
 * already exceed the coprocessor's 5M per-transaction depth limit, against ten people for exact amounts.
 *
 * Who can decrypt:
 *   - each recipient: only their own amount for that payout;
 *   - the payer: every amount they sent, the total, the policy outcome, their treasury, budget and reserve;
 *   - an auditor the payer names for a payout: that payout's total only, never the individual amounts.
 *
 * All or nothing: a payout pays every row in full, or pays nobody. The checks run on encrypted values with
 * FHE.select, so no plaintext branch reveals the outcome; a held payout still sends an encrypted zero to every
 * row, so an observer cannot tell a paid payout from a held one. Amounts recorded on receipts are the amounts the
 * token reports as actually transferred, never the amounts requested.
 *
 * There is no owner and no admin function: nobody but a payer can move that payer's treasury.
 */
contract WeepConfidentialPay is ZamaBscConfig, ReentrancyGuardTransient {
    /// @notice Most people in one payout. Bounded by the coprocessor's per-transaction FHE budget (see tests).
    uint256 public constant MAX_RECIPIENTS = 10;
    /// @notice Largest single row: 1,000,000 tokens at 6 decimals. Keeps every total far below 2^64.
    uint64 public constant MAX_ROW = 1_000_000 * 1e6;

    struct Policy {
        euint64 budget; // most one payout may total
        euint64 reserve; // least the treasury must keep after a payout
        uint32 version;
        bool active;
    }

    struct Payout {
        address payer;
        uint64 at;
        uint32 policyVersion; // 0 when the payer had no policy
        address auditor; // address(0) when none
        bytes32 ref;
        euint64 total; // sum of the amounts actually transferred
        ebool ok; // true when the payout passed every check and paid in full
    }

    /// @notice The confidential token this deployment pays in (fixed at deploy, so the token list is restricted).
    IERC7984 public immutable token;

    mapping(address payer => euint64) private _treasury;
    mapping(address payer => Policy) private _policy;
    mapping(address payer => mapping(bytes32 ref => bool)) public refUsed;

    Payout[] private _payouts;
    mapping(uint256 id => address[]) private _recipients;
    mapping(uint256 id => euint64[]) private _paid;
    mapping(address payer => uint256[]) private _sent;
    mapping(address recipient => uint256[]) private _received;

    event Deposited(address indexed payer);
    event Withdrawn(address indexed payer);
    event PolicySet(address indexed payer, uint32 version);
    event PolicyCleared(address indexed payer, uint32 version);
    event PayoutCreated(uint256 indexed id, address indexed payer, uint256 count, bytes32 ref);

    error NoRecipients();
    error TooManyRecipients(uint256 count, uint256 max);
    error LengthMismatch();
    error BadRecipient(address recipient);
    error DuplicateRecipient(address recipient);
    error RefAlreadyUsed(bytes32 ref);
    error UnknownPayout(uint256 id);
    error ZeroToken();

    constructor(IERC7984 token_) {
        if (address(token_) == address(0)) revert ZeroToken();
        token = token_;
    }

    // ── Treasury ───────────────────────────────────────────────────────────────

    /**
     * @notice Move confidential tokens from your wallet into your Weep treasury.
     * @dev Needs this contract set as your operator on the token (IERC7984.setOperator). The treasury grows by
     *      the amount the token reports as transferred, which is zero if your balance was short.
     */
    function deposit(externalEuint64 encryptedAmount, bytes calldata inputProof) external nonReentrant {
        euint64 amount = FHE.fromExternal(encryptedAmount, inputProof);
        FHE.allowTransient(amount, address(token));
        euint64 moved = token.confidentialTransferFrom(msg.sender, address(this), amount);
        _setTreasury(msg.sender, FHE.add(_treasury[msg.sender], moved));
        emit Deposited(msg.sender);
    }

    /// @notice Take tokens back out of your treasury. Asking for more than you hold moves nothing.
    function withdraw(externalEuint64 encryptedAmount, bytes calldata inputProof) external nonReentrant {
        euint64 amount = FHE.fromExternal(encryptedAmount, inputProof);
        euint64 held = _treasury[msg.sender];
        euint64 send = FHE.select(FHE.le(amount, held), amount, FHE.asEuint64(0));
        FHE.allowTransient(send, address(token));
        euint64 moved = token.confidentialTransfer(msg.sender, send);
        _setTreasury(msg.sender, FHE.sub(held, moved));
        emit Withdrawn(msg.sender);
    }

    // ── Policy ─────────────────────────────────────────────────────────────────

    /// @notice Set your encrypted payout rules: the most one payout may total, and the least to keep in treasury.
    function setPolicy(externalEuint64 encryptedBudget, externalEuint64 encryptedReserve, bytes calldata inputProof)
        external
    {
        Policy storage p = _policy[msg.sender];
        p.budget = FHE.fromExternal(encryptedBudget, inputProof);
        p.reserve = FHE.fromExternal(encryptedReserve, inputProof);
        p.version += 1;
        p.active = true;
        FHE.allowThis(p.budget);
        FHE.allow(p.budget, msg.sender);
        FHE.allowThis(p.reserve);
        FHE.allow(p.reserve, msg.sender);
        emit PolicySet(msg.sender, p.version);
    }

    /// @notice Turn your policy off. Payouts are then limited only by your treasury.
    function clearPolicy() external {
        Policy storage p = _policy[msg.sender];
        p.active = false;
        p.version += 1;
        emit PolicyCleared(msg.sender, p.version);
    }

    // ── Payouts ────────────────────────────────────────────────────────────────

    /**
     * @notice Pay each person an encrypted amount, from your treasury, all or nothing.
     * @param recipients Who gets paid, in order. Distinct, non-zero, not you, not this contract.
     * @param encryptedAmounts One encrypted amount per recipient (smallest token units), all under one proof.
     * @param ref Your own reference for this payout (e.g. a hash of the shift and date). Each ref pays once.
     * @param auditor Who may decrypt this payout's total, or address(0) for nobody.
     */
    function pay(
        address[] calldata recipients,
        externalEuint64[] calldata encryptedAmounts,
        bytes calldata inputProof,
        bytes32 ref,
        address auditor
    ) external nonReentrant returns (uint256 id) {
        _checkRecipients(recipients);
        if (encryptedAmounts.length != recipients.length) revert LengthMismatch();

        euint64[] memory amounts = new euint64[](recipients.length);
        for (uint256 i; i < recipients.length; ++i) {
            amounts[i] = FHE.fromExternal(encryptedAmounts[i], inputProof);
        }
        id = _settle(recipients, amounts, ref, auditor);
    }

    // ── Reads ──────────────────────────────────────────────────────────────────

    /// @notice Your treasury balance (encrypted; you can decrypt it).
    function treasuryOf(address payer) external view returns (euint64) {
        return _treasury[payer];
    }

    /// @notice A payer's policy: encrypted budget and reserve, its version, and whether it is on.
    function policyOf(address payer)
        external
        view
        returns (euint64 budget, euint64 reserve, uint32 version, bool active)
    {
        Policy storage p = _policy[payer];
        return (p.budget, p.reserve, p.version, p.active);
    }

    function payoutCount() external view returns (uint256) {
        return _payouts.length;
    }

    /// @notice A payout's public facts and its encrypted total and outcome (decryptable by the payer; the total also by the auditor).
    function payout(uint256 id) external view returns (Payout memory p, address[] memory recipients) {
        if (id >= _payouts.length) revert UnknownPayout(id);
        return (_payouts[id], _recipients[id]);
    }

    /// @notice What one recipient actually received in a payout (encrypted; that recipient and the payer can decrypt it).
    function paidTo(uint256 id, address recipient) external view returns (euint64) {
        if (id >= _payouts.length) revert UnknownPayout(id);
        address[] storage list = _recipients[id];
        for (uint256 i; i < list.length; ++i) {
            if (list[i] == recipient) return _paid[id][i];
        }
        revert BadRecipient(recipient);
    }

    /// @notice Every encrypted amount in a payout, in recipient order (only the payer can decrypt them all).
    function paidAll(uint256 id) external view returns (euint64[] memory) {
        if (id >= _payouts.length) revert UnknownPayout(id);
        return _paid[id];
    }

    function payoutsSentBy(address payer) external view returns (uint256[] memory) {
        return _sent[payer];
    }

    function payoutsReceivedBy(address recipient) external view returns (uint256[] memory) {
        return _received[recipient];
    }

    // ── Internals ──────────────────────────────────────────────────────────────

    function _checkRecipients(address[] calldata recipients) private view {
        uint256 n = recipients.length;
        if (n == 0) revert NoRecipients();
        if (n > MAX_RECIPIENTS) revert TooManyRecipients(n, MAX_RECIPIENTS);
        for (uint256 i; i < n; ++i) {
            address r = recipients[i];
            if (r == address(0) || r == msg.sender || r == address(this) || r == address(token)) {
                revert BadRecipient(r);
            }
            for (uint256 j; j < i; ++j) {
                if (recipients[j] == r) revert DuplicateRecipient(r);
            }
        }
    }

    /**
     * Checks, then pays. Every check is encrypted and folded into one ebool:
     *   every row is above zero and at most MAX_ROW, the total is within the treasury, and, with a policy, within the budget and leaving the reserve.
     * Then each row sends select(ok, amount, 0) and records what the token actually moved.
     */
    function _settle(address[] calldata recipients, euint64[] memory amounts, bytes32 ref, address auditor)
        private
        returns (uint256 id)
    {
        if (refUsed[msg.sender][ref]) revert RefAlreadyUsed(ref);
        refUsed[msg.sender][ref] = true;

        uint256 n = recipients.length;
        // Each row's own check is independent of the others, so they run side by side; only the cheap ANDs chain.
        ebool ok = FHE.and(FHE.gt(amounts[0], uint64(0)), FHE.le(amounts[0], MAX_ROW));
        for (uint256 i = 1; i < n; ++i) {
            ok = FHE.and(ok, FHE.and(FHE.gt(amounts[i], uint64(0)), FHE.le(amounts[i], MAX_ROW)));
        }
        // Rows above MAX_ROW fail `ok`; any wraparound in this sum only happens when `ok` is already false.
        euint64 total = FHE.sum(amounts);

        euint64 held = _treasury[msg.sender];
        ebool covered = FHE.le(total, held);
        ok = FHE.and(ok, covered);

        Policy storage p = _policy[msg.sender];
        uint32 version;
        if (p.active) {
            version = p.version;
            // held - total only matters when covered is true, so it cannot wrap where it is used
            ebool keepsReserve = FHE.le(p.reserve, FHE.sub(held, total));
            ok = FHE.and(ok, FHE.and(FHE.le(total, p.budget), keepsReserve));
        }

        id = _payouts.length;
        euint64[] storage paid = _paid[id];
        euint64[] memory movedAll = new euint64[](n);
        euint64 zero = FHE.asEuint64(0);
        for (uint256 i; i < n; ++i) {
            euint64 send = FHE.select(ok, amounts[i], zero);
            FHE.allowTransient(send, address(token));
            euint64 moved = token.confidentialTransfer(recipients[i], send);
            movedAll[i] = moved;
            FHE.allowThis(moved);
            FHE.allow(moved, msg.sender);
            FHE.allow(moved, recipients[i]);
            paid.push(moved);
            _received[recipients[i]].push(id);
        }
        euint64 sent = FHE.sum(movedAll);
        _setTreasury(msg.sender, FHE.sub(held, sent));

        FHE.allowThis(sent);
        FHE.allow(sent, msg.sender);
        if (auditor != address(0)) FHE.allow(sent, auditor);
        FHE.allowThis(ok);
        FHE.allow(ok, msg.sender);

        _payouts.push(
            Payout({
                payer: msg.sender,
                at: uint64(block.timestamp),
                policyVersion: version,
                auditor: auditor,
                ref: ref,
                total: sent,
                ok: ok
            })
        );
        _recipients[id] = recipients;
        _sent[msg.sender].push(id);
        emit PayoutCreated(id, msg.sender, n, ref);
    }

    function _setTreasury(address payer, euint64 value) private {
        _treasury[payer] = value;
        FHE.allowThis(value);
        FHE.allow(value, payer);
    }
}
