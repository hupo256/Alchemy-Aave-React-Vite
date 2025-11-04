// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import 'forge-std/Test.sol';
import {IERC20} from '../src/IERC20.sol';
import {IAavePool} from '../src/IAavePool.sol';

contract AaveSupplyForkTest is Test {
  address constant USDC = 0x1c7D4B196Cb0C7B01d743Fbc6116a902379C7238;
  address constant AAVE_POOL = 0x6Ae43d3271ff6888e7Fc43Fd7321a503ff738951;

  address aa;

  function setUp() public {
    // 从环境读取 AA 地址，未设置则使用一个占位地址
    try vm.envAddress('AA_ADDR') returns (address a) {
      aa = a;
    } catch {
      aa = address(0x4f4D69bfBDA91C6DB5C16ef63cc2d319E09bc5b6);
    }
  }

  function test_readBalancesAndAllowance() public view {
    uint256 bal = IERC20(USDC).balanceOf(aa);
    uint256 alw = IERC20(USDC).allowance(aa, AAVE_POOL);
    console2.log('AA USDC balance:', bal); // 6 decimals
    console2.log('AA->Pool allowance:', alw);
  }

  function test_supplyOneUsdc_succeeds_ifBalanceEnough() public {
    // 读初始余额
    uint256 beforeBal = IERC20(USDC).balanceOf(aa);
    console2.log('before USDC:', beforeBal);
    vm.assume(beforeBal >= 1_000_000); // 至少 1 USDC，避免误报

    // 授权给 Pool（max）
    vm.startPrank(aa);
    bool ok = IERC20(USDC).approve(AAVE_POOL, type(uint256).max);
    assertTrue(ok, 'approve should succeed');
    // 真实 supply 1 USDC
    IAavePool(AAVE_POOL).supply(USDC, 1_000_000, aa, 0); // 1e6
    vm.stopPrank();

    // 断言余额减少 1 USDC（6 位小数）
    uint256 afterBal = IERC20(USDC).balanceOf(aa);
    console2.log('after USDC:', afterBal);
    assertEq(beforeBal - afterBal, 1_000_000, 'USDC should decrease by 1');
  }
}
