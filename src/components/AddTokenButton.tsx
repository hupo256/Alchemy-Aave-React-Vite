// 一键添加到 MetaMask 的按钮组件
type AddTokenButtonProps = {
  symbol: string
  address: string
  decimals: number
  logoUrl: string
}
export default function AddTokenButton(props: AddTokenButtonProps) {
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
