// SPDX-License-Identifier: MIT
pragma solidity ^0.8.27;

import {TestFhevm, EncryptedInput, TypedValue} from "@fhevm/forge/TestFhevm.sol";
import {FhevmHCUMeter} from "@fhevm/forge/IFhevm.sol";
import {ebool, euint64, externalEuint64} from "@fhevm/solidity/lib/FHE.sol";
import {WeepConfidentialPay} from "../src/WeepConfidentialPay.sol";
import {MockConfidentialToken} from "./mocks/MockConfidentialToken.sol";

contract WeepConfidentialPayTest is TestFhevm {
    // Production caps for one transaction (Zama coprocessor): total HCU and the deepest dependent chain.
    uint256 constant HCU_PER_TX = 20_000_000;
    uint256 constant HCU_DEPTH_PER_TX = 5_000_000;
    uint64 constant USDC = 1e6;

    MockConfidentialToken token;
    WeepConfidentialPay pay;

    address payer;
    uint256 payerKey;
    address ama;
    uint256 amaKey;
    address kai;
    uint256 kaiKey;
    address joe;
    uint256 joeKey;
    address auditor;
    uint256 auditorKey;
    address stranger;
    uint256 strangerKey;

    function setUp() public override {
        (payer, payerKey) = makeAddrAndKey("payer");
        (ama, amaKey) = makeAddrAndKey("ama");
        (kai, kaiKey) = makeAddrAndKey("kai");
        (joe, joeKey) = makeAddrAndKey("joe");
        (auditor, auditorKey) = makeAddrAndKey("auditor");
        (stranger, strangerKey) = makeAddrAndKey("stranger");

        token = new MockConfidentialToken();
        pay = new WeepConfidentialPay(token);
        token.mint(payer, uint64(1_000 * USDC));
        vm.prank(payer);
        token.setOperator(address(pay), uint48(block.timestamp + 1 days));
    }

    // ── helpers ────────────────────────────────────────────────────────────────

    function _deposit(address who, uint64 amount) internal {
        (externalEuint64 h, bytes memory proof) = encryptUint64(amount, address(pay), who);
        vm.prank(who);
        pay.deposit(h, proof);
    }

    function _three() internal view returns (address[] memory r) {
        r = new address[](3);
        r[0] = joe;
        r[1] = ama;
        r[2] = kai;
    }

    function _amounts(uint64[] memory values, address from)
        internal
        returns (externalEuint64[] memory hs, bytes memory proof)
    {
        TypedValue[] memory tv = new TypedValue[](values.length);
        for (uint256 i; i < values.length; ++i) {
            tv[i] = tvUint64(values[i]);
        }
        EncryptedInput memory e = encryptValues(tv, address(pay), from);
        hs = new externalEuint64[](values.length);
        for (uint256 i; i < values.length; ++i) {
            hs[i] = e.externalEuint64At(i);
        }
        proof = e.inputProof();
    }

    function _pay(address[] memory to, uint64[] memory values, bytes32 ref, address aud) internal returns (uint256) {
        (externalEuint64[] memory hs, bytes memory proof) = _amounts(values, payer);
        vm.prank(payer);
        return pay.pay(to, hs, proof, ref, aud);
    }

    function _setPolicy(uint64 budget, uint64 reserve) internal {
        EncryptedInput memory e = encryptValues(tvUint64(budget), tvUint64(reserve), address(pay), payer);
        externalEuint64 b = e.externalEuint64At(0);
        externalEuint64 r = e.externalEuint64At(1);
        bytes memory proof = e.inputProof();
        vm.prank(payer);
        pay.setPolicy(b, r, proof);
    }

    function _list(uint64 a, uint64 b, uint64 c) internal pure returns (uint64[] memory v) {
        v = new uint64[](3);
        v[0] = a;
        v[1] = b;
        v[2] = c;
    }

    function _bal(address who) internal returns (uint64) {
        return plaintextOf(token.confidentialBalanceOf(who));
    }

    function _treasury() internal returns (uint64) {
        return plaintextOf(pay.treasuryOf(payer));
    }

    function _ok(uint256 id) internal returns (bool) {
        (WeepConfidentialPay.Payout memory p,) = pay.payout(id);
        return decrypt(p.ok, address(pay), payerKey);
    }

    // ── treasury ───────────────────────────────────────────────────────────────

    function test_deposit_movesActualAmount_andOnlyPayerCanRead() public {
        _deposit(payer, uint64(400 * USDC));
        assertEq(decrypt(pay.treasuryOf(payer), address(pay), payerKey), 400 * USDC);
        assertEq(_bal(payer), 600 * USDC);
        assertEq(_bal(address(pay)), 400 * USDC);

        euint64 t = pay.treasuryOf(payer);
        vm.expectRevert();
        this.decryptAs(t, strangerKey);
    }

    function test_deposit_moreThanWalletHolds_movesNothing() public {
        _deposit(payer, uint64(5_000 * USDC));
        assertEq(_treasury(), 0, "token moved zero, treasury records zero");
        assertEq(_bal(payer), 1_000 * USDC);
    }

    function test_withdraw_returnsFunds_andOverdrawMovesNothing() public {
        _deposit(payer, uint64(300 * USDC));
        (externalEuint64 h, bytes memory proof) = encryptUint64(uint64(500 * USDC), address(pay), payer);
        vm.prank(payer);
        pay.withdraw(h, proof);
        assertEq(_treasury(), 300 * USDC, "overdraw held");
        assertEq(_bal(payer), 700 * USDC);

        (h, proof) = encryptUint64(uint64(120 * USDC), address(pay), payer);
        vm.prank(payer);
        pay.withdraw(h, proof);
        assertEq(_treasury(), 180 * USDC);
        assertEq(_bal(payer), 820 * USDC);
    }

    function test_withdraw_cannotTouchSomeoneElsesTreasury() public {
        _deposit(payer, uint64(300 * USDC));
        (externalEuint64 h, bytes memory proof) = encryptUint64(uint64(300 * USDC), address(pay), stranger);
        vm.prank(stranger);
        pay.withdraw(h, proof); // stranger's own treasury is empty
        assertEq(_bal(stranger), 0);
        assertEq(_treasury(), 300 * USDC);
        assertEq(_bal(address(pay)), 300 * USDC);
    }

    function test_proofBoundToSender_rejectsReplayByAnotherWallet() public {
        (externalEuint64 h, bytes memory proof) = encryptUint64(uint64(10 * USDC), address(pay), payer);
        vm.prank(stranger);
        vm.expectRevert();
        pay.deposit(h, proof);
    }

    // ── fixed amounts ──────────────────────────────────────────────────────────

    function test_pay_happyPath_eachSeesOnlyTheirOwn() public {
        _deposit(payer, uint64(500 * USDC));
        uint256 id =
            _pay(_three(), _list(uint64(33_340_000), uint64(33_330_000), uint64(33_330_000)), "shift-1", auditor);

        assertTrue(_ok(id));
        assertEq(decrypt(pay.paidTo(id, joe), address(pay), joeKey), 33_340_000);
        assertEq(decrypt(pay.paidTo(id, ama), address(pay), amaKey), 33_330_000);
        assertEq(decrypt(pay.paidTo(id, kai), address(pay), kaiKey), 33_330_000);
        assertEq(_bal(joe), 33_340_000);
        assertEq(_treasury(), 400 * USDC);

        // Payer reads every row and the total; the auditor reads the total only.
        (WeepConfidentialPay.Payout memory p, address[] memory to) = pay.payout(id);
        assertEq(to.length, 3);
        assertEq(decrypt(p.total, address(pay), payerKey), 100 * USDC);
        assertEq(decrypt(p.total, address(pay), auditorKey), 100 * USDC);

        euint64 amaRow = pay.paidTo(id, ama);
        vm.expectRevert();
        this.decryptAs(amaRow, kaiKey); // a co-recipient
        vm.expectRevert();
        this.decryptAs(amaRow, auditorKey); // the auditor
        vm.expectRevert();
        this.decryptAs(amaRow, strangerKey); // anyone else
        vm.expectRevert();
        this.decryptBoolAs(p.ok, strangerKey);
    }

    function test_pay_shortTreasury_paysNobody() public {
        _deposit(payer, uint64(50 * USDC));
        uint256 id = _pay(_three(), _list(uint64(30 * USDC), uint64(30 * USDC), uint64(30 * USDC)), "r", address(0));
        assertFalse(_ok(id));
        assertEq(_bal(joe) + _bal(ama) + _bal(kai), 0);
        assertEq(_treasury(), 50 * USDC);
        assertEq(decrypt(pay.paidTo(id, ama), address(pay), amaKey), 0, "recipient sees a zero, not a partial");
    }

    function test_pay_zeroRow_paysNobody() public {
        _deposit(payer, uint64(500 * USDC));
        uint256 id = _pay(_three(), _list(uint64(10 * USDC), 0, uint64(10 * USDC)), "r", address(0));
        assertFalse(_ok(id));
        assertEq(_treasury(), 500 * USDC);
    }

    function test_pay_rowAboveCap_paysNobody() public {
        token.mint(payer, uint64(2_000_000 * USDC));
        _deposit(payer, uint64(1_500_000 * USDC));
        uint256 id =
            _pay(_three(), _list(uint64(1_000_001 * USDC), uint64(1 * USDC), uint64(1 * USDC)), "r", address(0));
        assertFalse(_ok(id));
        assertEq(_treasury(), 1_500_000 * USDC);
    }

    // ── policy ─────────────────────────────────────────────────────────────────

    function test_policy_overBudget_paysNobody() public {
        _deposit(payer, uint64(500 * USDC));
        _setPolicy(uint64(80 * USDC), 0);
        uint256 id = _pay(_three(), _list(uint64(30 * USDC), uint64(30 * USDC), uint64(30 * USDC)), "r", address(0));
        assertFalse(_ok(id));
        assertEq(_treasury(), 500 * USDC);
        assertEq(_bal(joe) + _bal(ama) + _bal(kai), 0);
        (WeepConfidentialPay.Payout memory p,) = pay.payout(id);
        assertEq(p.policyVersion, 1);
    }

    function test_policy_belowReserve_paysNobody() public {
        _deposit(payer, uint64(100 * USDC));
        _setPolicy(uint64(1_000 * USDC), uint64(20 * USDC));
        uint256 id = _pay(_three(), _list(uint64(30 * USDC), uint64(30 * USDC), uint64(30 * USDC)), "r", address(0));
        assertFalse(_ok(id), "would leave 10, reserve is 20");
        assertEq(_treasury(), 100 * USDC);
    }

    function test_policy_withinBudgetAndReserve_pays() public {
        _deposit(payer, uint64(100 * USDC));
        _setPolicy(uint64(90 * USDC), uint64(10 * USDC));
        uint256 id = _pay(_three(), _list(uint64(30 * USDC), uint64(30 * USDC), uint64(30 * USDC)), "r", address(0));
        assertTrue(_ok(id), "exactly at budget and exactly at reserve");
        assertEq(_treasury(), 10 * USDC);
    }

    function test_policy_readableByPayerOnly_andClearable() public {
        _setPolicy(uint64(90 * USDC), uint64(10 * USDC));
        (euint64 b, euint64 r, uint32 v, bool active) = pay.policyOf(payer);
        assertEq(decrypt(b, address(pay), payerKey), 90 * USDC);
        assertEq(decrypt(r, address(pay), payerKey), 10 * USDC);
        assertEq(v, 1);
        assertTrue(active);
        vm.expectRevert();
        this.decryptAs(b, strangerKey);

        vm.prank(payer);
        pay.clearPolicy();
        (,, v, active) = pay.policyOf(payer);
        assertEq(v, 2);
        assertFalse(active);
    }

    // ── input validation and replay ────────────────────────────────────────────

    function test_reverts_onBadRecipientLists() public {
        _deposit(payer, uint64(500 * USDC));
        uint64[] memory v = _list(1, 1, 1);
        (externalEuint64[] memory hs, bytes memory proof) = _amounts(v, payer);

        address[] memory dup = _three();
        dup[2] = joe;
        vm.prank(payer);
        vm.expectRevert(abi.encodeWithSelector(WeepConfidentialPay.DuplicateRecipient.selector, joe));
        pay.pay(dup, hs, proof, "a", address(0));

        address[] memory zero = _three();
        zero[1] = address(0);
        vm.prank(payer);
        vm.expectRevert(abi.encodeWithSelector(WeepConfidentialPay.BadRecipient.selector, address(0)));
        pay.pay(zero, hs, proof, "b", address(0));

        address[] memory self = _three();
        self[0] = payer;
        vm.prank(payer);
        vm.expectRevert(abi.encodeWithSelector(WeepConfidentialPay.BadRecipient.selector, payer));
        pay.pay(self, hs, proof, "c", address(0));

        vm.prank(payer);
        vm.expectRevert(WeepConfidentialPay.NoRecipients.selector);
        pay.pay(new address[](0), new externalEuint64[](0), proof, "d", address(0));

        address[] memory two = new address[](2);
        two[0] = joe;
        two[1] = ama;
        vm.prank(payer);
        vm.expectRevert(WeepConfidentialPay.LengthMismatch.selector);
        pay.pay(two, hs, proof, "e", address(0));

        address[] memory many = new address[](11);
        for (uint256 i; i < 11; ++i) {
            // forge-lint: disable-next-line(unsafe-typecast) small test constants
            many[i] = address(uint160(0x1000 + i));
        }
        vm.prank(payer);
        vm.expectRevert(abi.encodeWithSelector(WeepConfidentialPay.TooManyRecipients.selector, 11, 10));
        pay.pay(many, new externalEuint64[](11), proof, "f", address(0));
    }

    function test_reverts_onRepeatedRef_noDoublePay() public {
        _deposit(payer, uint64(500 * USDC));
        _pay(_three(), _list(uint64(1 * USDC), uint64(1 * USDC), uint64(1 * USDC)), "once", address(0));
        (externalEuint64[] memory hs, bytes memory proof) = _amounts(_list(1, 1, 1), payer);
        address[] memory to = _three();
        vm.prank(payer);
        // forge-lint: disable-next-line(unsafe-typecast) small test constants
        vm.expectRevert(abi.encodeWithSelector(WeepConfidentialPay.RefAlreadyUsed.selector, bytes32("once")));
        pay.pay(to, hs, proof, "once", address(0));
        assertEq(_bal(joe), 1 * USDC, "paid exactly once");
    }

    function test_reads_indexesAndUnknownIds() public {
        _deposit(payer, uint64(500 * USDC));
        uint256 id = _pay(_three(), _list(uint64(1 * USDC), uint64(1 * USDC), uint64(1 * USDC)), "r", address(0));
        assertEq(pay.payoutCount(), 1);
        assertEq(pay.payoutsSentBy(payer)[0], id);
        assertEq(pay.payoutsReceivedBy(ama)[0], id);
        assertEq(pay.paidAll(id).length, 3);
        vm.expectRevert(abi.encodeWithSelector(WeepConfidentialPay.UnknownPayout.selector, 7));
        pay.payout(7);
        vm.expectRevert(abi.encodeWithSelector(WeepConfidentialPay.BadRecipient.selector, stranger));
        pay.paidTo(id, stranger);
    }

    // ── coprocessor budget ─────────────────────────────────────────────────────

    function test_hcu_fullPayout_fitsOneTransaction() public {
        token.mint(payer, uint64(10_000 * USDC));
        _deposit(payer, uint64(10_000 * USDC));
        _setPolicy(uint64(10_000 * USDC), uint64(1 * USDC));
        address[] memory to = new address[](10);
        uint64[] memory v = new uint64[](10);
        for (uint256 i; i < 10; ++i) {
            // forge-lint: disable-next-line(unsafe-typecast) small test constants
            to[i] = address(uint160(0x2000 + i));
            v[i] = uint64((i + 1) * USDC);
        }
        (externalEuint64[] memory hs, bytes memory proof) = _amounts(v, payer);
        resetHCU();
        vm.prank(payer);
        uint256 id = pay.pay(to, hs, proof, "hcu", address(0));
        FhevmHCUMeter memory m = lastHCU();
        emit log_named_uint("pay x10 HCU per tx", m.transaction);
        emit log_named_uint("pay x10 HCU depth", m.maxHandle);
        assertLe(m.transaction, HCU_PER_TX);
        assertLe(m.maxHandle, HCU_DEPTH_PER_TX);
        assertTrue(_ok(id));
    }

    // ── properties ─────────────────────────────────────────────────────────────

    /// Tokens are conserved and a payout is all or nothing, for any amounts and treasury.
    function testFuzz_conservation_allOrNothing(uint64 t, uint64 a, uint64 b, uint64 c) public {
        t = uint64(bound(t, 0, 1_000 * USDC));
        a = uint64(bound(a, 0, 600 * USDC));
        b = uint64(bound(b, 0, 600 * USDC));
        c = uint64(bound(c, 0, 600 * USDC));
        _deposit(payer, t);
        uint256 id = _pay(_three(), _list(a, b, c), "fuzz", address(0));

        uint256 total = uint256(a) + b + c;
        bool shouldPay = a > 0 && b > 0 && c > 0 && total <= t;
        assertEq(plaintextOf(_okHandle(id)), shouldPay);
        uint256 received = uint256(_bal(joe)) + _bal(ama) + _bal(kai);
        assertEq(received, shouldPay ? total : 0);
        assertEq(uint256(_treasury()) + received, t, "treasury + paid = deposited");
        assertEq(uint256(_bal(address(pay))), _treasury(), "contract holds exactly the treasury");
        assertEq(uint256(_bal(payer)) + t, 1_000 * USDC);
    }

    function _okHandle(uint256 id) internal view returns (ebool) {
        (WeepConfidentialPay.Payout memory p,) = pay.payout(id);
        return p.ok;
    }

    // External wrappers so expectRevert can catch a denied decryption.
    function decryptAs(euint64 h, uint256 key) external returns (uint64) {
        return decrypt(h, address(pay), key);
    }

    function decryptBoolAs(ebool h, uint256 key) external returns (bool) {
        return decrypt(h, address(pay), key);
    }
}
