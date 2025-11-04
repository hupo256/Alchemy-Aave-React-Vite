import { type Address, type Hash } from 'viem'
import { privateKeyToAccount } from 'viem/accounts'
import { LocalAccountSigner, sepolia } from '@alchemy/aa-core'
import { createModularAccountAlchemyClient } from '@alchemy/aa-alchemy'
import { ALCHEMY_API_KEY, ALCHEMY_GAS_MANAGER_POLICY_ID } from '@/config/constants'

// Use Alchemy-provided Sepolia chain
// const sepoliaWithRpc is removed

export async function createAASmartAccount(_ownerAddress: Address, ownerPrivateKey?: `0x${string}`) {
  // 验证 API Key
  if (!ALCHEMY_API_KEY) {
    throw new Error('缺少 Alchemy API Key，请在 .env 文件中配置 VITE_ALCHEMY_API_KEY')
  }

  // Create owner signer
  // Note: In production, you would integrate with user's wallet for signing
  const owner = ownerPrivateKey
    ? privateKeyToAccount(ownerPrivateKey)
    : privateKeyToAccount('0x0000000000000000000000000000000000000000000000000000000000000001') // Placeholder for demo/read-only

  const signer = new LocalAccountSigner(owner)

  try {
    // Create Modular Account client with Alchemy
    const client = await createModularAccountAlchemyClient({
      apiKey: ALCHEMY_API_KEY,
      chain: sepolia,
      signer,
      // 开启 Gas Manager 赞助（若提供 policyId）
      gasManagerConfig: ALCHEMY_GAS_MANAGER_POLICY_ID ? { policyId: ALCHEMY_GAS_MANAGER_POLICY_ID } : undefined,
    })

    return client
  } catch (error) {
    console.error('创建智能账户客户端失败:', error)
    throw new Error(`无法创建智能账户: ${error instanceof Error ? error.message : '未知错误'}`)
  }
}

export function isGasSponsoredEnabled() {
  return Boolean(ALCHEMY_GAS_MANAGER_POLICY_ID)
}

// 创建不带 Gas 赞助的 AA 客户端（用于回退）
export async function createAASmartAccountUnsponsored(_ownerAddress: Address, ownerPrivateKey?: `0x${string}`) {
  if (!ALCHEMY_API_KEY) {
    throw new Error('缺少 Alchemy API Key，请在 .env 文件中配置 VITE_ALCHEMY_API_KEY')
  }

  const owner = ownerPrivateKey
    ? privateKeyToAccount(ownerPrivateKey)
    : privateKeyToAccount('0x0000000000000000000000000000000000000000000000000000000000000001')
  const signer = new LocalAccountSigner(owner)

  try {
    const client = await createModularAccountAlchemyClient({
      apiKey: ALCHEMY_API_KEY,
      chain: sepolia,
      signer,
      gasManagerConfig: undefined,
    })
    return client
  } catch (error) {
    console.error('创建无赞助智能账户客户端失败:', error)
    throw new Error(`无法创建无赞助智能账户: ${error instanceof Error ? error.message : '未知错误'}`)
  }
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
