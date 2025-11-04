// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import 'forge-std/Test.sol';

contract InvariantExample is Test {
  // 一个演示用的不可变属性：常数不应被修改
  uint256 internal constant K = 42;

  function invariant_constant_is_42() public pure {
    assertEq(K, 42);
  }
}
