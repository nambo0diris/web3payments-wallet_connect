'use client'

import { useMemo, useState } from 'react'
import { useAccount, useChainId, useSignMessage } from 'wagmi'
import { useQueryClient } from '@tanstack/react-query'

function buildAuthMessage(params: {
  domain: string
  address: string
  uri: string
  chainId: number
  nonce: string
}) {
  const issuedAt = new Date().toISOString()
  const exp = new Date(Date.now() + 5 * 60 * 1000).toISOString()

  return `${params.domain} wants you to sign in with your wallet:
${params.address}

URI: ${params.uri}
Chain ID: ${params.chainId}
Nonce: ${params.nonce}
Issued At: ${issuedAt}
Expiration Time: ${exp}
`
}

export function SignInWithWallet() {
  const { address, isConnected } = useAccount()
  const chainId = useChainId()
  const { signMessageAsync } = useSignMessage()
  const qc = useQueryClient()

  const API = process.env.NEXT_PUBLIC_API_URL
  const APP_URL = process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000'
  const DOMAIN = useMemo(() => {
    try {
      return new URL(APP_URL).host // localhost:3000
    } catch {
      return 'localhost'
    }
  }, [APP_URL])

  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [ok, setOk] = useState<string | null>(null)

  const onSignIn = async () => {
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

    setIsLoading(true)
    try {
      // 1) nonce
      const nonceRes = await fetch(`${API}/auth/nonce`, {
        method: 'POST',
        credentials: 'include',
      })
      if (!nonceRes.ok) throw new Error('Nonce request failed')
      const { nonce } = (await nonceRes.json()) as { nonce: string }
      if (!nonce) throw new Error('Nonce missing')

      // 2) message
      const message = buildAuthMessage({
        domain: DOMAIN,
        address,
        uri: APP_URL,
        chainId,
        nonce,
      })

      // 3) sign
      const signature = await signMessageAsync({ message })

      // 4) verify (sets JWT cookie)
      const verifyRes = await fetch(`${API}/auth/verify`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message, signature }),
      })
      if (!verifyRes.ok) {
        const text = await verifyRes.text().catch(() => '')
        throw new Error(text || 'Verify failed')
      }

      setOk('Signed in ✅')

      // 5) refresh /me for AccountSummary
      await qc.invalidateQueries({ queryKey: ['me'] })
    } catch (e: any) {
      setError(e?.message ?? 'Sign-in failed')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="rounded-xl border border-zinc-800 bg-zinc-950/40 px-3 py-3">
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="text-xs text-zinc-400">Auth</div>
            <div className="mt-1 text-sm text-zinc-200">
              {isConnected ? (
                <>
                  Ready to sign in as{' '}
                  <span className="font-mono text-xs text-zinc-300">{address}</span>
                </>
              ) : (
                'Connect your wallet to continue.'
              )}
            </div>
          </div>

          <button
            onClick={onSignIn}
            disabled={!isConnected || isLoading}
            className="rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 text-sm text-zinc-200 hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isLoading ? 'Signing…' : 'Sign to login'}
          </button>
        </div>

        {ok && (
          <div className="mt-3 rounded-xl border border-emerald-900/60 bg-emerald-950/30 px-3 py-2 text-xs text-emerald-200">
            {ok}
          </div>
        )}

        {error && (
          <div className="mt-3 rounded-xl border border-rose-900/60 bg-rose-950/30 px-3 py-2 text-xs text-rose-200">
            {error}
          </div>
        )}
      </div>

      <p className="text-xs text-zinc-500">
        This signature is free (no gas). It creates/logs into your account on the backend.
      </p>
    </div>
  )
}
