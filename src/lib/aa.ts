import { type Address, type Hash } from 'viem'
import { privateKeyToAccount } from 'viem/accounts'
import { sepolia } from 'viem/chains'
import { LocalAccountSigner } from '@alchemy/aa-core'
import { createModularAccountAlchemyClient } from '@alchemy/aa-alchemy'
import { ALCHEMY_API_KEY } from '@/config/constants'

export async function createAASmartAccount(
  _ownerAddress: Address,
  ownerPrivateKey?: `0x${string}`
) {
  // Create owner signer
  // Note: In production, you would integrate with user's wallet for signing
  const owner = ownerPrivateKey
    ? privateKeyToAccount(ownerPrivateKey)
    : privateKeyToAccount(
        '0x0000000000000000000000000000000000000000000000000000000000000001'
      ) // Placeholder for demo/read-only

  const signer = new LocalAccountSigner(owner)

  // Create Modular Account client with Alchemy
  const client = await createModularAccountAlchemyClient({
    apiKey: ALCHEMY_API_KEY,
    chain: sepolia,
    signer,
  })

  return client
}

export async function sendUserOperation(
  client: Awaited<ReturnType<typeof createAASmartAccount>>,
  calls: Array<{ to: Address; data: `0x${string}`; value?: bigint }>
): Promise<Hash> {
  const result = await client.sendUserOperation({
    uo: calls.map((call) => ({
      target: call.to,
      data: call.data,
      value: call.value || 0n,
    })),
  })

  return result.hash
}

export async function waitForUserOperation(
  client: Awaited<ReturnType<typeof createAASmartAccount>>,
  userOpHash: Hash
): Promise<Hash> {
  const txHash = await client.waitForUserOperationTransaction({
    hash: userOpHash,
  })

  return txHash
}
