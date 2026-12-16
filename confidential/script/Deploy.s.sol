// SPDX-License-Identifier: MIT
pragma solidity ^0.8.27;

import {Script, console2} from "forge-std/Script.sol";
import {IERC7984} from "@openzeppelin/confidential-contracts/interfaces/IERC7984.sol";
import {WeepConfidentialPay} from "../src/WeepConfidentialPay.sol";

/// @notice Deploys WeepConfidentialPay on BNB Smart Chain testnet, settling in Zama's confidential USDC (cUSDCMock).
///   npm run deploy:bsc-testnet
contract Deploy is Script {
    /// cUSDCMock on BNB Smart Chain testnet: an ERC-7984 wrapper over USDCMock, listed in Zama's token registry.
    address constant CUSDC_BSC_TESTNET = 0xbD875FBC6048461f703691793049Da082CeF9e78;

    function run() external returns (WeepConfidentialPay pay) {
        require(block.chainid == 97, "BNB Smart Chain testnet only");
        address token = vm.envOr("CUSDC", CUSDC_BSC_TESTNET);
        vm.startBroadcast(vm.envUint("PRIVATE_KEY"));
        pay = new WeepConfidentialPay(IERC7984(token));
        vm.stopBroadcast();
        console2.log("WeepConfidentialPay", address(pay));
        console2.log("token", token);
    }
}
