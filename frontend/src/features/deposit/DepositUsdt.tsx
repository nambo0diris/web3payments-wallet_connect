'use client'

import { useMemo, useState } from 'react'
import { useAccount, useChainId, useSwitchChain, useWriteContract } from 'wagmi'
import { useQueryClient } from '@tanstack/react-query'
import { parseUnits } from 'viem'
import { CHAINS, USDT } from '@shared'
import { ERC20_ABI, DEPOSIT_ABI } from '@/shared/abi' // см. ниже

function getDepositContract(chainId: number) {
  if (chainId === CHAINS.bsc.id) return process.env.NEXT_PUBLIC_DEPOSIT_CONTRACT_BSC as `0x${string}`
  if (chainId === CHAINS.polygon.id) return process.env.NEXT_PUBLIC_DEPOSIT_CONTRACT_POLYGON as `0x${string}`
  throw new Error('Unsupported chain')
}

export function DepositUsdt() {
  const { address, isConnected } = useAccount()
  const currentChainId = useChainId()
  const { switchChainAsync } = useSwitchChain()
  const { writeContractAsync } = useWriteContract()
  const qc = useQueryClient()

  const API = process.env.NEXT_PUBLIC_API_URL

  const [selectedChainId, setSelectedChainId] = useState<number>(CHAINS.bsc.id)
  const [amount, setAmount] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [ok, setOk] = useState<string | null>(null)

  const usdtAddress = (USDT[selectedChainId]?.address ?? '') as `0x${string}`
  const depositContract = useMemo(() => getDepositContract(selectedChainId), [selectedChainId])

  // USDT почти везде 6 decimals — фиксируем для MVP (быстро и надёжно)
  const decimals = 6

  const onDeposit = async () => {
    setError(null)
    setOk(null)

    if (!API) {
      setError('NEXT_PUBLIC_API_URL is not set')
      return
    }
    if (!isConnected || !address) {
      setError('Connect wallet first')
      return
    }

    const trimmed = amount.trim().replace(',', '.')
    if (!trimmed) {
      setError('Enter amount')
      return
    }

    // простая валидация числа
    if (!/^\d+(\.\d+)?$/.test(trimmed)) {
      setError('Invalid amount format')
      return
    }

    setIsLoading(true)
    try {
      // 1) switch chain
      if (currentChainId !== selectedChainId) {
        await switchChainAsync({ chainId: selectedChainId })
      }

      const value = parseUnits(trimmed, decimals)

      // 2) approve USDT -> deposit contract
      await writeContractAsync({
        chainId: selectedChainId,
        address: usdtAddress,
        abi: ERC20_ABI,
        functionName: 'approve',
        args: [depositContract, value],
      })

      // 3) depositToken(USDT, amount)
      const txHash = await writeContractAsync({
        chainId: selectedChainId,
        address: depositContract,
        abi: DEPOSIT_ABI,
        functionName: 'depositToken',
        args: [usdtAddress, value],
      })

      // 4) backend confirm (validates tx receipt + logs, writes DB, updates allocation)
      const r = await fetch(`${API}/deposits/confirm`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ chainId: selectedChainId, txHash }),
      })
      if (!r.ok) {
        const text = await r.text().catch(() => '')
        throw new Error(text || 'Deposit confirm failed')
      }

      setOk('Deposit confirmed ✅')
      setAmount('')

      // 5) refresh /me
      await qc.invalidateQueries({ queryKey: ['me'] })
    } catch (e: any) {
      setError(e?.message ?? 'Deposit failed')
    } finally {
      setIsLoading(false)
    }
  }

  const onMaxDemo = () => setAmount('100')

  return (
    <div className="flex flex-col gap-3">
      <div className="grid gap-3 rounded-xl border border-zinc-800 bg-zinc-950/40 p-3">
        <div className="grid gap-2 sm:grid-cols-2">
          <div className="grid gap-1">
            <label className="text-xs text-zinc-400">Network</label>
            <select
              value={selectedChainId}
              onChange={(e) => setSelectedChainId(Number(e.target.value))}
              className="h-10 rounded-xl border border-zinc-800 bg-zinc-900 px-3 text-sm text-zinc-200 outline-none focus:ring-2 focus:ring-zinc-700"
            >
              <option value={CHAINS.bsc.id}>BSC</option>
              <option value={CHAINS.polygon.id}>Polygon</option>
            </select>
          </div>

          <div className="grid gap-1">
            <label className="text-xs text-zinc-400">Amount (USDT)</label>
            <div className="flex gap-2">
              <input
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="100"
                className="h-10 w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3 text-sm text-zinc-200 outline-none focus:ring-2 focus:ring-zinc-700"
              />
              <button
                type="button"
                onClick={onMaxDemo}
                className="h-10 shrink-0 rounded-xl border border-zinc-800 bg-zinc-900 px-3 text-sm text-zinc-200 hover:bg-zinc-800"
              >
                100
              </button>
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div className="text-xs text-zinc-500">
            USDT (whitelisted):{' '}
            <span className="font-mono text-[11px] text-zinc-300">{usdtAddress}</span>
          </div>

          <button
            onClick={onDeposit}
            disabled={!isConnected || isLoading}
            className="h-10 rounded-xl border border-zinc-800 bg-zinc-900 px-4 text-sm text-zinc-200 hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isLoading ? 'Processing…' : 'Deposit USDT'}
          </button>
        </div>

        {ok && (
          <div className="rounded-xl border border-emerald-900/60 bg-emerald-950/30 px-3 py-2 text-xs text-emerald-200">
            {ok}
          </div>
        )}

        {error && (
          <div className="rounded-xl border border-rose-900/60 bg-rose-950/30 px-3 py-2 text-xs text-rose-200">
            {error}
          </div>
        )}
      </div>

      <p className="text-xs text-zinc-500">
        This sends two transactions: <span className="text-zinc-300">approve</span> and{' '}
        <span className="text-zinc-300">deposit</span>.
      </p>
    </div>
  )
}
