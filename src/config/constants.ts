import { sepolia } from "viem/chains";

export const CHAIN = sepolia;

export const ALCHEMY_API_KEY = import.meta.env.VITE_ALCHEMY_API_KEY || "";
export const PIMLICO_API_KEY = import.meta.env.VITE_PIMLICO_API_KEY || "";

// SimpleAccount Factory address on Sepolia
export const SIMPLE_ACCOUNT_FACTORY_ADDRESS =
  "0x9406Cc6185a346906296840746125a0E44976454";

// Aave V3 Sepolia addresses
export const AAVE_V3_POOL_ADDRESS =
  "0x6Ae43d3271ff6888e7Fc43Fd7321a503ff738951";

// USDC on Sepolia
export const USDC_ADDRESS = "0x94a9D9AC8a22534E3FaCa9F4e7F2E2cf85d5E4C8";

// Entry Point v0.6
export const ENTRY_POINT_ADDRESS = "0x5FF137D4b0FDCD49DcA30c7CF57E578a026d2789";
