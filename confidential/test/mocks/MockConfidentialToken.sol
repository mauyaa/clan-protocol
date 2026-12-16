// SPDX-License-Identifier: MIT
pragma solidity ^0.8.27;

import {FHE, euint64} from "@fhevm/solidity/lib/FHE.sol";
import {ZamaBscConfig} from "@fhevm/solidity/config/ZamaConfig.sol";
import {ERC7984} from "@openzeppelin/confidential-contracts/token/ERC7984/ERC7984.sol";

/// @dev Test-only stand-in for cUSDCMock: OpenZeppelin's ERC-7984 with an open plaintext mint.
contract MockConfidentialToken is ERC7984, ZamaBscConfig {
    constructor() ERC7984("Confidential USDC (Test)", "cUSDC", "") {}

    function decimals() public pure override returns (uint8) {
        return 6;
    }

    function mint(address to, uint64 amount) external {
        _mint(to, FHE.asEuint64(amount));
    }
}
