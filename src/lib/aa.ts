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
    const errorMessage = error instanceof Error ? error.message : String(error)

    // 提供更友好的错误信息
    if (errorMessage.includes('Policy ID') && errorMessage.includes('not found')) {
      throw new Error(
        'Policy ID 未找到。请确保：\n' +
          '1. Policy ID 与 API Key 属于同一个 Alchemy App\n' +
          '2. Policy 状态为 Active\n' +
          '3. Policy 配置的网络与当前网络匹配（Sepolia Testnet）\n' +
          '详细说明请查看 docs/CREATE_PAYMASTER_POLICY.md'
      )
    }

    throw new Error(`无法创建智能账户: ${errorMessage}`)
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

export async function waitForUserOperation(client: Awaited<ReturnType<typeof createAASmartAccount>>, userOpHash: Hash): Promise<Hash> {
  const txHash = await client.waitForUserOperationTransaction({
    hash: userOpHash,
  })

  return txHash
}

/**
 * 检查是否是 "policy has ended" 错误（策略已结束，不应回退）
 */
function isPolicyEndedError(err: unknown): boolean {
  try {
    if (!err) return false

    // 检查错误消息中是否包含 "policy has ended"
    const checkMessage = (msg: string): boolean => {
      if (!msg) return false
      const lowerMsg = msg.toLowerCase()
      return lowerMsg.includes('policy has ended') || lowerMsg.includes('policy ended')
    }

    // 如果是 Error 实例，检查 message
    if (err instanceof Error) {
      if (checkMessage(err.message)) return true
      // 有时 message 中包含序列化的 JSON
      try {
        const parsed = JSON.parse(err.message)
        if (parsed && typeof parsed === 'object') {
          const msg = String((parsed as Record<string, unknown>).message || '')
          if (checkMessage(msg)) return true
        }
      } catch {
        // ignore parsing errors
      }
    }

    // 如果是普通对象，检查常见字段
    if (typeof err === 'object' && err !== null) {
      const anyErr = err as Record<string, unknown>

      // 检查顶层 message
      if (typeof anyErr.message === 'string' && checkMessage(anyErr.message)) return true

      // nested response structures (axios / fetch wrapper)
      if (anyErr.response && typeof anyErr.response === 'object') {
        const response = anyErr.response as Record<string, unknown>

        if (response.data && typeof response.data === 'object') {
          const data = response.data as Record<string, unknown>
          // Alchemy may wrap error under data.error
          if (data.error && typeof data.error === 'object') {
            const error = data.error as Record<string, unknown>
            const emsg = String(error.message || '')
            if (checkMessage(emsg)) return true
          }
          // sometimes message is directly present
          if (typeof data.message === 'string' && checkMessage(data.message)) return true
        }
      }

      // some providers include cause
      if (anyErr.cause && typeof anyErr.cause === 'object') {
        const cause = anyErr.cause as Record<string, unknown>
        if (typeof cause.message === 'string' && checkMessage(cause.message)) return true
      }
    }
  } catch {
    // ignore parsing errors and fall through
  }

  return false
}

/**
 * 发送 UserOperation 并在 Paymaster 策略配额超限时回退到 unsponsored（用户自付 Gas）。
 * 返回最终交易哈希和是否使用了 paymaster。
 */
// 更稳健地检测 Paymaster 配额/策略错误：
// - 支持检查标准 JSON-RPC error.code（例如 -32602）
// - 支持检查可能出现在不同字段中的错误信息
// - 排除 "policy has ended" 错误（策略已结束不应回退）
function isPaymasterQuotaError(err: unknown): boolean {
  // 首先检查是否是 "policy has ended" 错误，如果是则不应回退
  if (isPolicyEndedError(err)) {
    return false
  }

  try {
    if (!err) return false
    // 如果是 Error 实例，检查 message
    if (err instanceof Error) {
      const msg = err.message || ''
      if (msg.includes("Policy's max count per spender exceeded")) return true
      if (msg.includes('Policy') && msg.includes('exceeded')) return true
      if (msg.toLowerCase().includes('max count per spender')) return true
      if (msg.toLowerCase().includes('max per spender')) return true
      if (msg.toLowerCase().includes('quota')) return true
      if (msg.toLowerCase().includes('rate limit')) return true
      if (msg.toLowerCase().includes('too many requests')) return true
      if (msg.includes('429')) return true
      // 有时 message 中包含序列化的 JSON
      try {
        const parsed = JSON.parse(msg)
        if (parsed && typeof parsed === 'object') {
          const parsedMsg = String((parsed as Record<string, unknown>).message || '')
          // 检查解析后的消息，排除 "policy has ended"
          if (parsedMsg.toLowerCase().includes('policy has ended')) return false
          if ((parsed as Record<string, unknown>).code === -32602) {
            // 只有当不是 "policy has ended" 时才返回 true
            return !parsedMsg.toLowerCase().includes('policy has ended')
          }
        }
      } catch {
        // ignore parsing errors
      }
    }

    // 如果是普通对象，检查常见字段
    if (typeof err === 'object' && err !== null) {
      const anyErr = err as Record<string, unknown>

      // 检查消息字段，排除 "policy has ended"
      const msg = String(anyErr.message || '')
      if (msg.toLowerCase().includes('policy has ended')) return false

      // JSON-RPC top-level code
      // 只有当不是 "policy has ended" 时才认为是配额错误
      if (typeof anyErr.code === 'number' && anyErr.code === -32602) {
        return !msg.toLowerCase().includes('policy has ended')
      }
      // some providers return numeric HTTP status on the error object
      if (typeof anyErr.status === 'number' && anyErr.status === 429) return true
      // nested response structures (axios / fetch wrapper)
      if (anyErr.response && typeof anyErr.response === 'object') {
        const response = anyErr.response as Record<string, unknown>
        // HTTP status based detection
        if (typeof response.status === 'number' && response.status === 429) return true

        if (response.data && typeof response.data === 'object') {
          const data = response.data as Record<string, unknown>
          // Alchemy may wrap error under data.error
          if (data.error && typeof data.error === 'object') {
            const error = data.error as Record<string, unknown>
            const emsg = String(error.message || '')
            // 排除 "policy has ended"
            if (emsg.toLowerCase().includes('policy has ended')) return false
            if (typeof error.code === 'number' && error.code === -32602) {
              return !emsg.toLowerCase().includes('policy has ended')
            }
            if (emsg.includes('Policy') && emsg.includes('exceeded')) return true
            if (emsg.toLowerCase().includes('quota')) return true
            if (emsg.toLowerCase().includes('rate limit')) return true
            if (emsg.toLowerCase().includes('too many requests')) return true
            if (emsg.includes('429')) return true
          }
          // sometimes message is directly present
          if (typeof data.message === 'string') {
            const m = data.message
            if (m.toLowerCase().includes('policy has ended')) return false
            if (m.includes('Policy') && m.includes('exceeded')) return true
            if (m.toLowerCase().includes('quota')) return true
            if (m.toLowerCase().includes('rate limit')) return true
            if (m.toLowerCase().includes('too many requests')) return true
            if (m.includes('429')) return true
          }
        }
      }

      // some providers include cause
      if (anyErr.cause && typeof anyErr.cause === 'object') {
        const cause = anyErr.cause as Record<string, unknown>
        const cm = String(cause.message || '')
        if (cm.toLowerCase().includes('policy has ended')) return false
        if (typeof cause.code === 'number' && cause.code === -32602) {
          return !cm.toLowerCase().includes('policy has ended')
        }
        if (cm.includes('Policy') && cm.includes('exceeded')) return true
        if (cm.toLowerCase().includes('quota')) return true
        if (cm.toLowerCase().includes('rate limit')) return true
        if (cm.toLowerCase().includes('too many requests')) return true
        if (cm.includes('429')) return true
      }
    }
  } catch {
    // ignore parsing errors and fall through
  }

  return false
}

export async function sendUserOperationWithFallback(
  eoaAddress: Address,
  client: Awaited<ReturnType<typeof createAASmartAccount>>,
  calls: Array<{ to: Address; data: `0x${string}`; value?: bigint }>,
  onLog?: (message: string) => void,
  onTelemetry?: (payload: Record<string, unknown>) => void
): Promise<{ txHash: Hash; usedPaymaster: boolean }> {
  const ts = () => new Date().toISOString()
  // Emit initial telemetry attempt
  try {
    onTelemetry?.({ event: 'attempt', ts: ts(), eoaAddress, calls: calls.length, sponsorPreferred: isGasSponsoredEnabled() })
  } catch {
    // ignore telemetry errors
  }

  onLog?.(`${ts()} - 正在通过 AA 客户端发送 UserOperation（尝试使用 sponsor）; calls=${calls.length}`)
  try {
    const hash = await sendUserOperation(client, calls)
    onLog?.(`${ts()} - sendUserOperation 返回 userOpHash=${hash}`)
    try {
      onTelemetry?.({ event: 'sent', ts: ts(), userOpHash: hash, sponsorAttempt: true })
    } catch {
      /* ignore telemetry errors */
    }

    const txHash = await waitForUserOperation(client, hash)
    onLog?.(`${ts()} - waitForUserOperation 返回 txHash=${txHash}（使用 paymaster）`)
    try {
      onTelemetry?.({ event: 'success', ts: ts(), txHash, usedPaymaster: true })
    } catch {
      /* ignore telemetry errors */
    }

    return { txHash, usedPaymaster: true }
  } catch (paymasterError) {
    // 记录原始错误摘要，便于调试
    try {
      console.warn('[AA] sendUserOperation error:', paymasterError)
      onLog?.(`${ts()} - sendUserOperation 出错: ${String((paymasterError as Error)?.message ?? paymasterError)}`)
      try {
        const errObj: Record<string, unknown> = { message: String((paymasterError as Error)?.message ?? paymasterError) }
        if (typeof paymasterError === 'object' && paymasterError !== null) {
          const anyErr = paymasterError as Record<string, unknown>
          if (typeof anyErr.code !== 'undefined') errObj.code = anyErr.code
          if (typeof anyErr.status !== 'undefined') errObj.status = anyErr.status
        }
        onTelemetry?.({
          event: 'error',
          ts: ts(),
          ...errObj,
          isPaymasterQuota: isPaymasterQuotaError(paymasterError),
          isPolicyEnded: isPolicyEndedError(paymasterError),
        })
      } catch {
        /* ignore telemetry errors */
      }
    } catch {
      // ignore logging errors
    }

    // 如果是 "policy has ended" 错误，直接抛出，不回退
    if (isPolicyEndedError(paymasterError)) {
      onLog?.(`${ts()} - ❌ Paymaster 策略已结束，无法使用免费 Gas 功能`)
      throw new Error('Paymaster 策略已结束，无法使用免费 Gas 功能。请稍后重试或使用其他支付方式。')
    }

    // 如果是 "Policy ID not found" 错误，提供详细的解决建议
    const errorMessage = String((paymasterError as Error)?.message ?? paymasterError)
    if (errorMessage.includes('Policy ID') && errorMessage.includes('not found')) {
      onLog?.(`${ts()} - ❌ Policy ID 未找到`)
      throw new Error(
        'Policy ID 未找到。\n' +
          '请确保：\n' +
          '1. Policy ID 与 API Key 属于同一个 Alchemy App\n' +
          '2. Policy 状态为 Active（在 Alchemy Dashboard 中检查）\n' +
          '3. Policy 配置的网络为 Sepolia Testnet\n' +
          '\n' +
          '解决方法：\n' +
          '- 在 Alchemy Dashboard 中找到当前 API Key 所属的 App\n' +
          '- 在该 App 的 "Gas Manager" 下创建新 Policy\n' +
          '- 或使用 Policy 所属 App 的 API Key\n' +
          '\n' +
          '详细说明请查看 docs/CREATE_PAYMASTER_POLICY.md'
      )
    }

    if (isPaymasterQuotaError(paymasterError)) {
      onLog?.(`${ts()} - ⚠️ 检测到 Paymaster 配额/策略错误，准备回退到无赞助客户端（用户自付 Gas）`)
      try {
        onTelemetry?.({ event: 'fallback_start', ts: ts(), reason: 'paymaster_quota' })
      } catch {
        /* ignore telemetry errors */
      }
      try {
        const unsponsored = await createAASmartAccountUnsponsored(eoaAddress)
        onLog?.(`${ts()} - 已创建无赞助 AA 客户端，准备重试 sendUserOperation（用户付费）`)
        try {
          onTelemetry?.({ event: 'fallback_created', ts: ts() })
        } catch {
          /* ignore telemetry errors */
        }

        const hash = await sendUserOperation(unsponsored, calls)
        onLog?.(`${ts()} - 无赞助 sendUserOperation 返回 userOpHash=${hash}`)
        try {
          onTelemetry?.({ event: 'fallback_sent', ts: ts(), userOpHash: hash })
        } catch {
          /* ignore telemetry errors */
        }

        const txHash = await waitForUserOperation(unsponsored, hash)
        onLog?.(`${ts()} - waitForUserOperation 返回 txHash=${txHash}（无赞助 / 用户自付）`)
        try {
          onTelemetry?.({ event: 'fallback_success', ts: ts(), txHash, usedPaymaster: false })
        } catch {
          /* ignore telemetry errors */
        }
        return { txHash, usedPaymaster: false }
      } catch (unsponsoredErr) {
        console.error('[AA] 无赞助重试失败:', unsponsoredErr)
        onLog?.(`${ts()} - 无赞助重试失败: ${String((unsponsoredErr as Error)?.message ?? unsponsoredErr)}`)
        try {
          onTelemetry?.({ event: 'fallback_error', ts: ts(), message: String((unsponsoredErr as Error)?.message ?? unsponsoredErr) })
        } catch {
          /* ignore telemetry errors */
        }
        throw unsponsoredErr
      }
    }

    // 非 Paymaster 配额相关错误，向上抛出以便调用方处理
    throw paymasterError
  }
}
