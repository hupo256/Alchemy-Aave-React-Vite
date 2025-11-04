// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

interface IERC20 {
  function balanceOf(address) external view returns (uint256);
  function decimals() external view returns (uint8);
  function allowance(address owner, address spender) external view returns (uint256);
}
