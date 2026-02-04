import { ConnectButtons } from '@/features/wallet/ConnectButtons'
import { SignInWithWallet } from '@/features/auth/SignInWithWallet'
import { DepositUsdt } from '@/features/deposit/DepositUsdt'
import { AccountSummary } from '@/features/account/AccountSummary'

export default function Page() {
  return (
    <main className="min-h-dvh bg-zinc-950 text-zinc-100">
      <div className="mx-auto max-w-3xl px-4 py-10">
        <header className="mb-8">
          <h1 className="text-3xl font-semibold tracking-tight">My Project</h1>
          <p className="mt-2 text-sm text-zinc-400">
            Connect wallet → sign to register/login → deposit USDT → see allocation & deposits.
          </p>
        </header>

        <div className="grid gap-4">
          <Section title="1) Connect wallet">
            <ConnectButtons />
          </Section>

          <Section title="2) Register / Login (signature)">
            <SignInWithWallet />
          </Section>

          <Section title="3) Deposit USDT">
            <DepositUsdt />
          </Section>

          <Section title="4) Your allocation & deposits">
            <AccountSummary />
          </Section>
        </div>

        <footer className="mt-10 text-xs text-zinc-500">
          TGE / claim network: <span className="font-medium text-zinc-300">BSC</span>
        </footer>
      </div>
    </main>
  )
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-2xl border border-zinc-800 bg-zinc-900/40 p-4 shadow-sm">
      <div className="mb-3 flex items-center justify-between gap-3">
        <h2 className="text-sm font-semibold text-zinc-200">{title}</h2>
      </div>
      {children}
    </section>
  )
}