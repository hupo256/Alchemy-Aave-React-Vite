import {
  createPublicClient,
  createWalletClient,
  http,
  type Address,
  type Chain,
  type Hash,
} from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { sepolia } from "viem/chains";
import {
  createSmartAccountClient,
  type SmartAccountClient,
} from "@alchemy/aa-core";
import { createLightAccount } from "@alchemy/aa-accounts";
import {
  ALCHEMY_API_KEY,
  PIMLICO_API_KEY,
  ENTRY_POINT_ADDRESS,
} from "@/config/constants";

const BUNDLER_URL = `https://api.pimlico.io/v2/sepolia/rpc?apikey=${PIMLICO_API_KEY}`;
const RPC_URL = `https://eth-sepolia.g.alchemy.com/v2/${ALCHEMY_API_KEY}`;

export async function createAASmartAccount(
  ownerAddress: Address,
  ownerPrivateKey?: `0x${string}`
): Promise<SmartAccountClient> {
  const chain = sepolia as Chain;

  // Create owner account from private key if provided
  const owner = ownerPrivateKey
    ? privateKeyToAccount(ownerPrivateKey)
    : ({ address: ownerAddress } as any);

  // Create public client
  const publicClient = createPublicClient({
    chain,
    transport: http(RPC_URL),
  });

  // Create Light Account (SimpleAccount implementation)
  const account = await createLightAccount({
    transport: http(RPC_URL),
    chain,
    signer: owner,
  });

  // Create smart account client with Pimlico bundler
  const smartAccountClient = createSmartAccountClient({
    account,
    chain,
    bundlerTransport: http(BUNDLER_URL),
    userOperation: {
      estimateFeesPerGas: async () => {
        const fees = await publicClient.estimateFeesPerGas();
        return {
          maxFeePerGas: fees.maxFeePerGas || 0n,
          maxPriorityFeePerGas: fees.maxPriorityFeePerGas || 0n,
        };
      },
    },
  });

  return smartAccountClient;
}

export async function sendUserOperation(
  smartAccountClient: SmartAccountClient,
  calls: Array<{ to: Address; data: `0x${string}`; value?: bigint }>
): Promise<Hash> {
  const userOpHash = await smartAccountClient.sendUserOperation({
    uo: calls,
  });

  return userOpHash;
}

export async function waitForUserOperation(
  smartAccountClient: SmartAccountClient,
  userOpHash: Hash
): Promise<Hash> {
  const txHash = await smartAccountClient.waitForUserOperationTransaction({
    hash: userOpHash,
  });

  return txHash;
}
