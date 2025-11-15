import { parseUnits, formatUnits, type Address, type Hash } from 'viem'
import { createAASmartAccount, createAASmartAccountUnsponsored, sendUserOperation, waitForUserOperation } from './aa'
import { createAaveDepositSupertransaction } from './aave'
import { buildWethDepositCall } from './weth'
import { WETH_ADDRESS, AAVE_V3_POOL_ADDRESS } from '@/config/constants'
import { encodeFunctionData } from 'viem'
import { ERC20_ABI, AAVE_POOL_ABI } from '@/contracts/abis'

/**
 * 执行 UserOperation，支持 Paymaster 失败时自动回退到用户自付 Gas
 */
async function sendUserOperationWithFallback(
  eoaAddress: Address,
  smartAccount: Awaited<ReturnType<typeof createAASmartAccount>>,
  calls: Array<{ to: Address; data: `0x${string}`; value?: bigint }>,
  onLog?: (message: string) => void
): Promise<{ txHash: Hash; usedPaymaster: boolean }> {
  try {
    const hash = await sendUserOperation(smartAccount, calls)
    const txHash = await waitForUserOperation(smartAccount, hash)
    return { txHash, usedPaymaster: true }
  } catch (paymasterError) {
    const errorMsg = paymasterError instanceof Error ? paymasterError.message : String(paymasterError)

    // 检查是否是 Paymaster 配额超限错误
    if (errorMsg.includes('Policy') && errorMsg.includes('exceeded')) {
      onLog?.('⚠️ Paymaster 配额已用完，切换到用户自付 Gas 模式...')

      // 重新创建不使用 Paymaster 的智能账户
      const unsponsoredAccount = await createAASmartAccountUnsponsored(eoaAddress)
      const hash = await sendUserOperation(unsponsoredAccount, calls)
      const txHash = await waitForUserOperation(unsponsoredAccount, hash)

      onLog?.('💡 本次交易使用了您账户的 ETH 支付 Gas 费用')
      return { txHash, usedPaymaster: false }
    } else {
      // 其他错误直接抛出
      throw paymasterError
    }
  }
}

export interface DepositResult {
  success: boolean
  txHash?: Hash
  error?: string
  usedFallback?: boolean
  finalToken?: string
  finalAmount?: string
}

export interface DepositOptions {
  eoaAddress: Address
  smartAccountAddress: Address
  tokenAddress: Address
  tokenSymbol: string
  amount: string
  decimals: number
  ethBalance?: bigint
  onLog?: (message: string) => void
  isEthDeposit?: boolean // 新增：标记是否为 ETH 充值
}

/**
 * 智能充值函数：尝试充值指定代币，如果失败（Supply Cap 满）则自动切换到 WETH
 *
 * @param options 充值选项
 * @returns 充值结果
 */
export async function depositWithFallback(options: DepositOptions): Promise<DepositResult> {
  const { eoaAddress, smartAccountAddress, tokenAddress, tokenSymbol, amount, decimals, ethBalance, onLog, isEthDeposit } = options

  const log = (message: string) => {
    // console.log(`[DepositWithFallback] ${message}`)
    onLog?.(message)
  }

  try {
    log(`开始充值 ${amount} ${tokenSymbol}...`)

    // Step 1: 创建智能账户
    const smartAccount = await createAASmartAccount(eoaAddress)

    // 如果是 ETH 充值，直接转换为 WETH 并充值
    if (isEthDeposit) {
      return await depositEthAsWeth({
        eoaAddress,
        smartAccountAddress,
        amount,
        ethBalance: ethBalance ?? 0n,
        smartAccount,
        onLog,
      })
    }

    // Step 2: 尝试充值原始代币
    const amountWei = parseUnits(amount, decimals)
    log(`准备充值 ${amount} ${tokenSymbol} (${amountWei.toString()} wei)`)

    try {
      // 创建充值交易（批处理：授权 + 存入）
      const calls = createAaveDepositSupertransaction(tokenAddress, amountWei, smartAccountAddress)

      log(`批量执行：授权并存入 ${tokenSymbol} 到 Aave...`)
      const { txHash: finalTxHash, usedPaymaster } = await sendUserOperationWithFallback(
        eoaAddress,
        smartAccount,
        [
          { to: calls[0].to, data: calls[0].data }, // 授权
          { to: calls[1].to, data: calls[1].data }, // 存入
        ],
        log
      )

      log(`✅ 充值成功！交易哈希: ${finalTxHash}`)
      if (!usedPaymaster) {
        log('💡 Gas 费用由您的账户支付')
      }

      return {
        success: true,
        txHash: finalTxHash,
        usedFallback: false,
        finalToken: tokenSymbol,
        finalAmount: amount,
      }
    } catch (depositError) {
      const errorMessage = depositError instanceof Error ? depositError.message : String(depositError)

      // 检查是否是 Supply Cap 错误
      const isSupplyCapError =
        errorMessage.includes('Details: 51') ||
        errorMessage.includes('SUPPLY_CAP_EXCEEDED') ||
        errorMessage.includes('"message":"51"') ||
        errorMessage.includes('supply cap')

      if (!isSupplyCapError) {
        // 如果不是 Supply Cap 错误，直接抛出
        throw depositError
      }

      log(`⚠️ ${tokenSymbol} Supply Cap 已满，启动回退方案...`)

      // Step 3: 回退方案 - 使用 WETH
      return await depositWethFallback({
        eoaAddress,
        smartAccountAddress,
        amount,
        originalDecimals: decimals,
        ethBalance,
        onLog: log,
      })
    }
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error)
    log(`❌ 充值失败: ${errorMessage}`)

    return {
      success: false,
      error: errorMessage,
    }
  }
}

/**
 * WETH 回退充值逻辑
 */
async function depositWethFallback(options: {
  eoaAddress: Address
  smartAccountAddress: Address
  amount: string
  originalDecimals: number
  ethBalance?: bigint
  onLog: (message: string) => void
}): Promise<DepositResult> {
  const { eoaAddress, smartAccountAddress, amount, originalDecimals, ethBalance, onLog } = options

  try {
    onLog('🔄 启动 WETH 回退方案...')

    // 计算等值的 WETH 数量（假设 1:1，实际应该根据价格预言机）
    // 这里简化处理：如果原始代币是稳定币（6位小数），转换为18位小数的WETH
    const wethDecimals = 18
    let wethAmountWei: bigint

    if (originalDecimals === 6) {
      // USDC/USDT (6位) -> WETH (18位)
      // 假设 1 USDC ≈ 0.0003 ETH (示例汇率，实际应该查询预言机)
      // 这里简化：用相同数值但转换小数位
      const numericAmount = parseFloat(amount)
      wethAmountWei = parseUnits((numericAmount * 0.0003).toFixed(6), wethDecimals)
    } else {
      // 其他代币，使用相同数值
      wethAmountWei = parseUnits(amount, wethDecimals)
    }

    // 检查 ETH 余额
    if (ethBalance && ethBalance < wethAmountWei) {
      throw new Error(
        `ETH 余额不足：需要 ${formatUnits(wethAmountWei, wethDecimals)} ETH，当前只有 ${formatUnits(ethBalance, wethDecimals)} ETH`
      )
    }

    onLog(`准备将 ${formatUnits(wethAmountWei, wethDecimals)} ETH 转换为 WETH 并充值`)

    // Step 1: 创建智能账户
    const smartAccount = await createAASmartAccount(eoaAddress)

    // Step 2: 准备批处理交易数据
    onLog('准备批处理交易：转换 ETH 为 WETH，授权并充值到 Aave...')
    const wethDepositCall = buildWethDepositCall(WETH_ADDRESS as Address, wethAmountWei)
    const approveData = encodeFunctionData({
      abi: ERC20_ABI,
      functionName: 'approve',
      args: [AAVE_V3_POOL_ADDRESS as Address, wethAmountWei],
    })
    const supplyData = encodeFunctionData({
      abi: AAVE_POOL_ABI,
      functionName: 'supply',
      args: [
        WETH_ADDRESS as Address,
        wethAmountWei,
        smartAccountAddress,
        0, // referralCode
      ],
    })

    // Step 3: 批量执行：ETH -> WETH -> 授权 -> 存入 Aave
    const { txHash: finalTxHash, usedPaymaster } = await sendUserOperationWithFallback(
      eoaAddress,
      smartAccount,
      [
        {
          to: wethDepositCall.to,
          data: wethDepositCall.data,
          value: wethDepositCall.value,
        },
        { to: WETH_ADDRESS as Address, data: approveData },
        { to: AAVE_V3_POOL_ADDRESS as Address, data: supplyData },
      ],
      onLog
    )

    onLog(`✅ WETH 充值成功！交易哈希: ${finalTxHash}`)
    if (!usedPaymaster) {
      onLog('💡 Gas 费用由您的账户支付')
    }

    return {
      success: true,
      txHash: finalTxHash,
      usedFallback: true,
      finalToken: 'WETH',
      finalAmount: formatUnits(wethAmountWei, wethDecimals),
    }
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error)
    onLog(`❌ WETH 回退方案失败: ${errorMessage}`)

    throw new Error(`回退到 WETH 失败: ${errorMessage}`)
  }
}

/**
 * ETH 直接充值逻辑（转换为 WETH 后充值到 Aave）
 */
async function depositEthAsWeth(options: {
  eoaAddress: Address
  smartAccountAddress: Address
  amount: string
  ethBalance: bigint
  smartAccount: any
  onLog?: (message: string) => void
}): Promise<DepositResult> {
  const { smartAccountAddress, amount, ethBalance, smartAccount, onLog } = options

  const log = (message: string) => {
    onLog?.(message)
  }

  try {
    const wethDecimals = 18
    const wethAmountWei = parseUnits(amount, wethDecimals)

    // 检查 ETH 余额
    if (ethBalance < wethAmountWei) {
      throw new Error(
        `ETH 余额不足：需要 ${formatUnits(wethAmountWei, wethDecimals)} ETH，当前只有 ${formatUnits(ethBalance, wethDecimals)} ETH`
      )
    }

    log(`准备将 ${amount} ETH 转换为 WETH 并充值到 Aave`)

    // 准备批处理交易数据
    const wethDepositCall = buildWethDepositCall(WETH_ADDRESS as Address, wethAmountWei)
    const approveData = encodeFunctionData({
      abi: ERC20_ABI,
      functionName: 'approve',
      args: [AAVE_V3_POOL_ADDRESS as Address, wethAmountWei],
    })
    const supplyData = encodeFunctionData({
      abi: AAVE_POOL_ABI,
      functionName: 'supply',
      args: [
        WETH_ADDRESS as Address,
        wethAmountWei,
        smartAccountAddress,
        0, // referralCode
      ],
    })

    // 批量执行：ETH -> WETH -> 授权 -> 存入 Aave
    log('批量执行：转换 ETH 为 WETH，授权并充值到 Aave...')
    const { txHash: finalTxHash, usedPaymaster } = await sendUserOperationWithFallback(
      eoaAddress,
      smartAccount,
      [
        {
          to: wethDepositCall.to,
          data: wethDepositCall.data,
          value: wethDepositCall.value,
        },
        { to: WETH_ADDRESS as Address, data: approveData },
        { to: AAVE_V3_POOL_ADDRESS as Address, data: supplyData },
      ],
      log
    )

    log(`✅ ETH 充值成功！交易哈希: ${finalTxHash}`)
    if (!usedPaymaster) {
      log('💡 Gas 费用由您的账户支付')
    }

    return {
      success: true,
      txHash: finalTxHash,
      usedFallback: false,
      finalToken: 'WETH',
      finalAmount: amount,
    }
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error)
    log(`❌ ETH 充值失败: ${errorMessage}`)

    return {
      success: false,
      error: `ETH 充值失败: ${errorMessage}`,
    }
  }
}
