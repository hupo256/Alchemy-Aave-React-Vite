import { useAccount } from 'wagmi'
import { AccountInfo } from '@/components/AccountInfo'
import { WalletConnect } from '@/components/WalletConnect'
import { useAaAddress, useUsdcBalance, useEthBalance } from '@/lib/queries'
import { formatUnits } from 'viem'

export function Account() {
  const { address: eoaAddress, isConnected } = useAccount()
  const { data: scaAddress } = useAaAddress(isConnected && eoaAddress ? (eoaAddress as `0x${string}`) : undefined)
  const { data: usdcBalance } = useUsdcBalance(scaAddress)
  const { data: ethBalance } = useEthBalance(scaAddress)

  return (
    <div className="space-y-6">
      <div className="text-center">
        <h1 className="text-3xl font-bold text-gray-800 mb-2">账户管理</h1>
        <p className="text-gray-600">查看您的钱包和智能账户信息</p>
      </div>

      {/* 钱包连接 */}
      {!isConnected && (
        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-6 text-center">
          <p className="text-yellow-800 mb-4">请先连接钱包以查看账户信息</p>
          <WalletConnect />
        </div>
      )}

      {isConnected && (
        <>
          {/* EOA 账户信息 */}
          <div className="bg-white rounded-lg shadow-md p-6">
            <h2 className="text-xl font-bold text-gray-800 mb-4">EOA 账户（外部账户）</h2>
            <div className="space-y-3">
              <div>
                <label className="text-sm font-medium text-gray-600">钱包地址</label>
                <div className="mt-1 p-3 bg-gray-50 rounded-md font-mono text-sm break-all">{eoaAddress}</div>
              </div>
            </div>
          </div>

          {/* AA 智能账户信息 */}
          <div className="bg-white rounded-lg shadow-md p-6">
            <h2 className="text-xl font-bold text-gray-800 mb-4">AA 智能账户</h2>
            <div className="space-y-3">
              <div>
                <label className="text-sm font-medium text-gray-600">智能账户地址</label>
                <div className="mt-1 p-3 bg-gray-50 rounded-md font-mono text-sm break-all">{scaAddress || '加载中...'}</div>
              </div>
            </div>
          </div>

          {/* 余额信息 */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-gradient-to-br from-blue-500 to-blue-600 rounded-lg shadow-md p-6 text-white">
              <div className="text-sm opacity-90 mb-2">USDC 余额</div>
              <div className="text-3xl font-bold">{usdcBalance != null ? formatUnits(usdcBalance, 6) : '--'}</div>
              <div className="text-sm opacity-90 mt-1">USDC</div>
            </div>

            <div className="bg-gradient-to-br from-purple-500 to-purple-600 rounded-lg shadow-md p-6 text-white">
              <div className="text-sm opacity-90 mb-2">ETH 余额</div>
              <div className="text-3xl font-bold">{ethBalance != null ? parseFloat(formatUnits(ethBalance, 18)).toFixed(4) : '--'}</div>
              <div className="text-sm opacity-90 mt-1">ETH</div>
            </div>
          </div>

          {/* AccountInfo 组件 */}
          <AccountInfo />

          {/* 操作按钮 */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <button className="bg-blue-600 text-white py-3 px-4 rounded-lg hover:bg-blue-700 transition-colors">查看交易历史</button>
            <button className="bg-green-600 text-white py-3 px-4 rounded-lg hover:bg-green-700 transition-colors">导出账户数据</button>
            <button className="bg-gray-600 text-white py-3 px-4 rounded-lg hover:bg-gray-700 transition-colors">账户设置</button>
          </div>

          {/* 安全提示 */}
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
            <h3 className="font-medium text-blue-900 mb-2">💡 关于智能账户</h3>
            <ul className="text-sm text-blue-800 space-y-1 list-disc list-inside">
              <li>智能账户（AA）是基于 ERC-4337 标准的合约钱包</li>
              <li>可以实现批量操作、Gas 赞助等高级功能</li>
              <li>由您的 EOA 账户控制，安全可靠</li>
              <li>首次使用会自动部署，无需手动操作</li>
            </ul>
          </div>
        </>
      )}
    </div>
  )
}
