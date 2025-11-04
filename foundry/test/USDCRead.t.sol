// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import 'forge-std/Test.sol';
import {IERC20} from '../src/IERC20.sol';

contract USDCReadTest is Test {
  // Sepolia USDC 合约
  address constant USDC = 0x1c7D4B196Cb0C7B01d743Fbc6116a902379C7238;

  function setUp() public {}

  function test_decimals_is_6() public view {
    uint8 d = IERC20(USDC).decimals();
    assertEq(d, 6, 'USDC decimals should be 6 on Sepolia');
  }

  function test_read_balance_example() public view {
    // 示例 AA 地址（请替换为你的地址以复现）
    address aa = 0x4f4D69bfBDA91C6DB5C16ef63cc2d319E09bc5b6;
    uint256 bal = IERC20(USDC).balanceOf(aa);
    // 这里只做可读输出，不做断言
    console2.log('AA USDC balance (6 decimals):', bal);
  }
}
