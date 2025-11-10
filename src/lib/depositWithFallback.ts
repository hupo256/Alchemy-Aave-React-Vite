import { parseUnits, formatUnits, type Address, type Hash } from 'viem'
import { createAASmartAccount, sendUserOperation, waitForUserOperation } from './aa'
import { createAaveDepositSupertransaction } from './aave'
import { buildWethDepositCall } from './weth'
import { WETH_ADDRESS, AAVE_V3_POOL_ADDRESS } from '@/config/constants'
import { encodeFunctionData } from 'viem'
import { ERC20_ABI, AAVE_POOL_ABI } from '@/contracts/abis'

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
}

/**
 * 智能充值函数：尝试充值指定代币，如果失败（Supply Cap 满）则自动切换到 WETH
 *
 * @param options 充值选项
 * @returns 充值结果
 */
export async function depositWithFallback(options: DepositOptions): Promise<DepositResult> {
  const { eoaAddress, smartAccountAddress, tokenAddress, tokenSymbol, amount, decimals, ethBalance, onLog } = options

  const log = (message: string) => {
    // console.log(`[DepositWithFallback] ${message}`)
    onLog?.(message)
  }

  try {
    log(`开始充值 ${amount} ${tokenSymbol}...`)

    // Step 1: 创建智能账户
    const smartAccount = await createAASmartAccount(eoaAddress)

    // Step 2: 尝试充值原始代币
    const amountWei = parseUnits(amount, decimals)
    log(`准备充值 ${amount} ${tokenSymbol} (${amountWei.toString()} wei)`)

    try {
      // 创建充值交易
      const calls = createAaveDepositSupertransaction(tokenAddress, amountWei, smartAccountAddress)

      // 授权代币
      log(`授权 ${tokenSymbol}...`)
      const approveCall = calls[0]
      const approveHash = await sendUserOperation(smartAccount, [{ to: approveCall.to, data: approveCall.data }])
      await waitForUserOperation(smartAccount, approveHash)
      log(`${tokenSymbol} 授权完成`)

      // 存入 Aave
      log(`存入 ${tokenSymbol} 到 Aave...`)
      const depositCall = calls[1]
      const depositHash = await sendUserOperation(smartAccount, [{ to: depositCall.to, data: depositCall.data }])
      const finalTxHash = await waitForUserOperation(smartAccount, depositHash)

      log(`✅ 充值成功！交易哈希: ${finalTxHash}`)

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

    // Step 2: 构建 WETH deposit 调用（ETH -> WETH）
    onLog('转换 ETH 为 WETH...')
    const wethDepositCall = buildWethDepositCall(WETH_ADDRESS as Address, wethAmountWei)
    const wethDepositHash = await sendUserOperation(smartAccount, [
      {
        to: wethDepositCall.to,
        data: wethDepositCall.data,
        value: wethDepositCall.value,
      },
    ])
    await waitForUserOperation(smartAccount, wethDepositHash)
    onLog('✅ ETH 已转换为 WETH')

    // Step 3: 授权 WETH 给 Aave Pool
    onLog('授权 WETH 给 Aave...')
    const approveData = encodeFunctionData({
      abi: ERC20_ABI,
      functionName: 'approve',
      args: [AAVE_V3_POOL_ADDRESS as Address, wethAmountWei],
    })
    const approveHash = await sendUserOperation(smartAccount, [{ to: WETH_ADDRESS as Address, data: approveData }])
    await waitForUserOperation(smartAccount, approveHash)
    onLog('✅ WETH 授权完成')

    // Step 4: 存入 WETH 到 Aave
    onLog('存入 WETH 到 Aave...')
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
    const depositHash = await sendUserOperation(smartAccount, [{ to: AAVE_V3_POOL_ADDRESS as Address, data: supplyData }])
    const finalTxHash = await waitForUserOperation(smartAccount, depositHash)

    onLog(`✅ WETH 充值成功！交易哈希: ${finalTxHash}`)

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
