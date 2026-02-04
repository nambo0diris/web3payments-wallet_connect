'use client'

import { useAccount, useConnect, useDisconnect } from 'wagmi'

const ORDER = ['metaMask', 'coinbaseWallet', 'bybitWallet', 'walletConnect'] as const

export function ConnectButtons() {
  const { connectors, connectAsync, isPending, error } = useConnect()
  const { address } = useAccount()
  const { disconnect } = useDisconnect()

  const map = new Map(connectors.map((c) => [c.id, c]))
  const list = ORDER.map((id) => map.get(id)).filter(Boolean)

  if (address) {
    return (
      <div className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-3 rounded-xl border border-zinc-800 bg-zinc-950/40 px-3 py-2">
          <div className="text-sm">
            <div className="text-zinc-400">Connected</div>
            <div className="font-mono text-xs text-zinc-200">{address}</div>
          </div>
          <button
            onClick={() => disconnect()}
            className="rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 text-sm text-zinc-200 hover:bg-zinc-800"
          >
            Disconnect
          </button>
        </div>

        {error && (
          <div className="rounded-xl border border-rose-900/60 bg-rose-950/30 px-3 py-2 text-xs text-rose-200">
            {error.message}
          </div>
        )}
      </div>
    )
  }

  return (
    <div className="flex flex-wrap gap-2">
      {list.map((c) => (
        <button
          key={c!.id}
          disabled={isPending}
          onClick={async () => connectAsync({ connector: c! })}
          className="rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 text-sm text-zinc-200 hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {c!.name}
        </button>
      ))}

      {error && (
        <div className="mt-2 w-full rounded-xl border border-rose-900/60 bg-rose-950/30 px-3 py-2 text-xs text-rose-200">
          {error.message}
        </div>
      )}
    </div>
  )
}
