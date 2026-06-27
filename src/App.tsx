import { Navbar } from "@/components/navbar"
import { ConnectButton } from "@rainbow-me/rainbowkit"
import VaultCard from "@/components/vault-card"
  
export function App() {
  return (
    <main id="home" className="bg-grid min-h-svh px-6 py-12">
      <div className="mx-auto flex max-w-3xl flex-col gap-10">
        <header className="flex flex-col gap-3">
          <Navbar />
          <h1 className="font-display text-4xl leading-tight tracking-tight sm:text-5xl">
            Workshop Amikom
          </h1>
        </header>
        <ConnectButton accountStatus="avatar" showBalance={false} />
        <VaultCard />
      </div>
    </main>
  )
}

export default App
