// 一键添加到 MetaMask 的按钮组件
type AddTokenButtonProps = {
  symbol: string
  address: string
  decimals: number
  logoUrl: string
}
function AddTokenButton(props: AddTokenButtonProps) {
  const { symbol, address, decimals, logoUrl } = props
  async function handleAdd() {
    if (!(window as any).ethereum) {
      alert('请先安装 MetaMask')
      return
    }
    try {
      await (window as any).ethereum.request({
        method: 'wallet_watchAsset',
        params: {
          type: 'ERC20',
          options: {
            address,
            symbol,
            decimals,
            image: logoUrl,
          },
        },
      })
    } catch (e) {
      alert('添加失败：' + (e as any).message)
    }
  }
  return (
    <button className="px-2 py-1 text-xs border border-gray-300 rounded hover:bg-gray-100" onClick={handleAdd}>
      添加{symbol}到MetaMask
    </button>
  )
}
import { useAccount } from 'wagmi'
import { useEffect, useState } from 'react'
import { formatUnits } from 'viem'
import type { Address } from 'viem'
import { isGasSponsoredEnabled } from '@/lib/aa'
import { EOAToAAAssetTransfer } from './EOAToAAAssetTransfer'
import { MAX_UINT256 } from '@/lib/erc20'
import {
  useAaAddress,
  useEthBalance,
  useUsdcBalance,
  useDaiBalance,
  useLinkBalance,
  useATokenBalance,
  useAllowanceUSDC,
} from '@/lib/queries'

function formatEth(b?: bigint | null) {
  if (b == null) return '--'
  return `${formatUnits(b, 18)} ETH`
}
function formatUsdc(b?: bigint | null) {
  if (b == null) return '--'
  return `${formatUnits(b, 6)} USDC`
}

function formatDai(b?: bigint | null) {
  if (b == null) return '--'
  const val = Number(formatUnits(b, 18))
  return `${val.toFixed(4)} DAI`
}

function formatLink(b?: bigint | null) {
  if (b == null) return '--'
  const val = Number(formatUnits(b, 18))
  return `${val.toFixed(4)} LINK`
}

function formatAllowance(b?: bigint | null) {
  if (b == null) return '--'
  if (b === MAX_UINT256) return '无限（Max）'
  return `${formatUnits(b, 6)} USDC`
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-md bg-gray-50 border border-gray-100 p-2 px-4">
      <div className="text-[10px] text-gray-500 mb-0.5">{label}</div>
      <div className="text-xs font-mono text-gray-800 truncate">{value}</div>
    </div>
  )
}

export function StatusBar() {
  const { address: eoaAddress, isConnected } = useAccount()
  const [sca, setSca] = useState<Address | null>(null)

  const { data: scaAddr } = useAaAddress(isConnected && eoaAddress ? (eoaAddress as Address) : undefined)
  useEffect(() => setSca((scaAddr as Address) || null), [scaAddr])

  const { data: eoaEth } = useEthBalance(isConnected && eoaAddress ? (eoaAddress as Address) : undefined)
  const { data: aaEth } = useEthBalance(sca ?? undefined)

  const { data: eoaUsdc } = useUsdcBalance(isConnected && eoaAddress ? (eoaAddress as Address) : undefined)
  const { data: aaUsdc } = useUsdcBalance(sca ?? undefined)

  const { data: eoaDai } = useDaiBalance(isConnected && eoaAddress ? (eoaAddress as Address) : undefined)
  const { data: aaDai } = useDaiBalance(sca ?? undefined)

  const { data: eoaLink } = useLinkBalance(isConnected && eoaAddress ? (eoaAddress as Address) : undefined)
  const { data: aaLink } = useLinkBalance(sca ?? undefined)

  const { data: aaAllowance } = useAllowanceUSDC(sca ?? undefined)
  const { data: aaAToken } = useATokenBalance(sca ?? undefined)

  if (!isConnected) return null

  return (
    <div className="mb-4">
      <div className="w-full rounded-xl border border-gray-200 bg-white p-4">
        <div className="">
          {/* EOA 分块 */}
          <div className="rounded-lg border border-gray-100 p-3">
            <div className="flex items-center gap-4 mb-2">
              <h4 className="text-xs font-semibold text-gray-700">EOA 钱包</h4>
              <span className="text-[10px] text-gray-400 truncate font-mono">{eoaAddress}</span>
            </div>
            <div className="flex gap-2">
              <Stat label="EOA ETH" value={formatEth(eoaEth ?? null)} />
              <Stat label="EOA USDC" value={formatUsdc(eoaUsdc ?? null)} />
              <Stat label="EOA DAI" value={formatDai(eoaDai ?? null)} />
              <Stat label="EOA LINK" value={formatLink(eoaLink ?? null)} />
            </div>
            {/* 一键添加到 MetaMask 按钮组 */}
            <div className="flex gap-2 mt-2">
              <AddTokenButton
                symbol="USDC"
                address="0x94a9D9AC8a22534E3FaCa9F4e7F2E2cf85d5E4C8"
                decimals={6}
                logoUrl="https://cryptologos.cc/logos/usd-coin-usdc-logo.png"
              />
              <AddTokenButton
                symbol="DAI"
                address="0xFF34B3d4Aee8ddCd6F9AFFFB6Fe49bD371b8a357"
                decimals={18}
                logoUrl="https://cryptologos.cc/logos/multi-collateral-dai-dai-logo.png"
              />
              <AddTokenButton
                symbol="LINK"
                address="0xf8Fb3713D459D7C1018BD0A49D19b4C44290EBE5"
                decimals={18}
                logoUrl="https://cryptologos.cc/logos/chainlink-link-logo.png"
              />
            </div>
          </div>
          {/* AA 分块 */}
          <div className="rounded-lg border border-gray-100 p-3">
            <div className="flex items-center gap-6 mb-2">
              <div className="flex items-center gap-2">
                <h4 className="text-xs font-semibold text-gray-700">AA 智能账户</h4>
                <span
                  className={
                    'inline-block text-[10px] px-1.5 py-0.5 rounded-full ' +
                    (isGasSponsoredEnabled() ? 'bg-green-100 text-green-800' : 'bg-gray-200 text-gray-700')
                  }
                >
                  {isGasSponsoredEnabled() ? '赞助开启' : '未赞助'}
                </span>
              </div>

              {sca && (
                <div className="text-[10px] text-gray-400 truncate">
                  AA 地址：<span className="font-mono">{sca}</span>
                  <button
                    className="ml-2 inline-flex items-center px-1.5 py-0.5 rounded bg-gray-100 text-gray-600 hover:bg-gray-200"
                    onClick={() => navigator.clipboard?.writeText(sca)}
                    title="复制地址"
                  >
                    复制
                  </button>
                </div>
              )}
            </div>

            <div className="flex gap-2">
              <Stat label="AA ETH" value={formatEth(aaEth ?? null)} />
              <Stat label="AA USDC" value={formatUsdc(aaUsdc ?? null)} />
              <Stat label="AA DAI" value={formatDai(aaDai ?? null)} />
              <Stat label="AA LINK" value={formatLink(aaLink ?? null)} />
              <Stat label="USDC 授权" value={formatAllowance(aaAllowance)} />
              {aaAToken != null && <Stat label="aUSDC" value={formatUsdc(aaAToken)} />}
            </div>
          </div>
          {/* 新增：EOA 资产转 AA 组件 */}
          {/* <EOAToAAAssetTransfer
            eoaAddress={eoaAddress as Address}
            aaAddress={sca as Address}
            eoaEth={eoaEth}
            eoaUsdc={eoaUsdc}
            eoaDai={eoaDai}
            eoaLink={eoaLink}
          /> */}
        </div>
      </div>
    </div>
  )
}
