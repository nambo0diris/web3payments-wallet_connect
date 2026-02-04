'use client'

import { useQuery } from '@tanstack/react-query'

async function fetchMe() {
  const r = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/me`, {
    credentials: 'include',
  })
  if (!r.ok) throw new Error('Not signed in')
  return r.json()
}

export function AccountSummary() {
  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['me'],
    queryFn: fetchMe,
    retry: false,
    refetchOnWindowFocus: false,
  })

  if (isLoading) {
    return <div className="text-sm text-zinc-400">Loading…</div>
  }

  if (error) {
    return (
      <div className="flex items-center justify-between gap-3 rounded-xl border border-zinc-800 bg-zinc-950/40 px-3 py-3">
        <div className="text-sm text-zinc-400">Not signed in yet.</div>
        <button
          onClick={() => refetch()}
          className="rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 text-sm text-zinc-200 hover:bg-zinc-800"
        >
          Refresh
        </button>
      </div>
    )
  }

  return (
    <div className="grid gap-3">
      <div className="rounded-xl border border-zinc-800 bg-zinc-950/40 px-3 py-3">
        <div className="text-xs text-zinc-400">Wallet</div>
        <div className="mt-1 font-mono text-xs text-zinc-200">{data.user.address}</div>
      </div>

      <div className="rounded-xl border border-zinc-800 bg-zinc-950/40 px-3 py-3">
        <div className="flex items-center justify-between">
          <div className="text-xs text-zinc-400">Allocation</div>
        </div>
        <pre className="mt-2 overflow-auto rounded-lg bg-zinc-950/60 p-3 text-xs text-zinc-200">
          {JSON.stringify(data.allocations ?? [], null, 2)}
        </pre>
      </div>

      <div className="rounded-xl border border-zinc-800 bg-zinc-950/40 px-3 py-3">
        <div className="text-xs text-zinc-400">Deposits</div>
        <pre className="mt-2 overflow-auto rounded-lg bg-zinc-950/60 p-3 text-xs text-zinc-200">
          {JSON.stringify(data.deposits ?? [], null, 2)}
        </pre>
      </div>
    </div>
  )
}