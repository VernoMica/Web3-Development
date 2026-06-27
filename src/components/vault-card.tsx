import { useEffect, useState } from "react"
import { parseUnits } from "viem"
import {
  useAccount,
  useReadContract,
  useWaitForTransactionReceipt,
  useWriteContract,
} from "wagmi"

import { ArrowUpRightIcon } from "@/components/icons"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import {
  RUPIAH_TOKEN_ADDRESS,
  TOKEN_DECIMALS,
  TOKEN_SYMBOL,
  VAULT_ADDRESS,
  rupiahTokenAbi,
  vaultAbi,
} from "@/lib/contracts"
import {
  cleanNumeric,
  formatAmount,
  groupDigits,
  shortError,
  shortHash,
} from "@/lib/helpers"

type TxStatus = { ok: boolean; hash?: `0x${string}`; msg?: string } | null

export function VaultCard() {
  const { address } = useAccount()
  const [amount, setAmount] = useState("")
  const [lastAction, setLastAction] = useState("")
  const [showApproveNote, setShowApproveNote] = useState(false)
  const opts = { query: { enabled: !!address } }

  const wallet = useReadContract({
    address: RUPIAH_TOKEN_ADDRESS,
    abi: rupiahTokenAbi,
    functionName: "balanceOf",
    args: address ? [address] : undefined,
    ...opts,
  })
  const savings = useReadContract({
    address: VAULT_ADDRESS,
    abi: vaultAbi,
    functionName: "balances",
    args: address ? [address] : undefined,
    ...opts,
  })
  const allowance = useReadContract({
    address: RUPIAH_TOKEN_ADDRESS,
    abi: rupiahTokenAbi,
    functionName: "allowance",
    args: address ? [address, VAULT_ADDRESS] : undefined,
    ...opts,
  })

  const {
    writeContract,
    data: hash,
    isPending,
    error: writeError,
  } = useWriteContract()
  const {
    isLoading,
    isSuccess,
    isError,
    error: receiptError,
  } = useWaitForTransactionReceipt({ hash })

  useEffect(() => {
    if (isSuccess) {
      wallet.refetch()
      savings.refetch()
      allowance.refetch()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isSuccess])

  let wei: bigint | undefined
  try {
    const n = amount.startsWith(".") ? `0${amount}` : amount
    wei = n ? parseUnits(n, TOKEN_DECIMALS) : undefined
  } catch {
    wei = undefined
  }

  const busy = isPending || isLoading
  const disabled = !address || !wei || busy
  const show = (v?: bigint) =>
    address ? `${formatAmount(v, TOKEN_DECIMALS)} ${TOKEN_SYMBOL}` : "—"

  // Deposit butuh allowance ≥ jumlah; kalau kurang, Approve dulu.
  const needApprove = wei !== undefined && (allowance.data ?? 0n) < wei

  // Status transaksi diturunkan dari state hook (tanpa setState-di-effect).
  let status: TxStatus = null
  if (!busy) {
    if (isSuccess && hash) {
      status = { ok: true, hash }
    } else if (writeError || isError) {
      status = { ok: false, hash, msg: shortError(writeError ?? receiptError) }
    }
  }

  const label = (text: string) =>
    lastAction === text && busy ? "Loading…" : text

  return (
    <Card>
      <CardHeader>
        <CardTitle>Tabungan Vault</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-4 text-sm">
        <div className="grid grid-cols-2 gap-3">
          <div className="border-2 border-border bg-muted/40 px-3 py-2">
            <p className="text-xs text-muted-foreground">Saldo dompet</p>
            <p className="font-display text-base leading-tight">
              {show(wallet.data)}
            </p>
          </div>
          <div className="border-2 border-border bg-muted/40 px-3 py-2">
            <p className="text-xs text-muted-foreground">Tabunganmu</p>
            <p className="font-display text-base leading-tight">
              {show(savings.data)}
            </p>
          </div>
        </div>

        <Input
          inputMode="decimal"
          placeholder={`Jumlah ${TOKEN_SYMBOL}`}
          value={groupDigits(amount)}
          onChange={(e) => setAmount(cleanNumeric(e.target.value))}
        />

        <div className="flex flex-wrap gap-2">
          <Button
            variant="violet"
            disabled={disabled}
            onClick={() => {
              setLastAction("Mint")
              if (address && wei)
                writeContract({
                  address: RUPIAH_TOKEN_ADDRESS,
                  abi: rupiahTokenAbi,
                  functionName: "mint",
                  args: [address, wei],
                })
            }}
          >
            {label("Mint")}
          </Button>
          <Button
            variant="cyan"
            disabled={disabled}
            onClick={() => {
              setLastAction("Approve")
              if (wei)
                writeContract({
                  address: RUPIAH_TOKEN_ADDRESS,
                  abi: rupiahTokenAbi,
                  functionName: "approve",
                  args: [VAULT_ADDRESS, wei],
                })
            }}
          >
            {label("Approve")}
          </Button>
          <Button
            variant="lime"
            disabled={disabled}
            onClick={() => {
              if (needApprove) {
                setShowApproveNote(true)
                return
              }
              setShowApproveNote(false)
              setLastAction("Deposit")
              if (wei)
                writeContract({
                  address: VAULT_ADDRESS,
                  abi: vaultAbi,
                  functionName: "deposit",
                  args: [wei],
                })
            }}
          >
            {label("Deposit")}
          </Button>
          <Button
            variant="orange"
            disabled={disabled}
            onClick={() => {
              setLastAction("Withdraw")
              if (wei)
                writeContract({
                  address: VAULT_ADDRESS,
                  abi: vaultAbi,
                  functionName: "withdraw",
                  args: [wei],
                })
            }}
          >
            {label("Withdraw")}
          </Button>
        </div>

        {showApproveNote && needApprove && (
          <p className="text-xs text-muted-foreground">
            Allowance kurang — klik <strong>Approve</strong> dulu sebelum
            Deposit.
          </p>
        )}

        {status && (
          <p className="text-xs">
            Transaksi {lastAction} {status.ok ? "sukses" : "gagal"}:{" "}
            {status.hash ? (
              <a
                href={`https://sepolia.etherscan.io/tx/${status.hash}`}
                target="_blank"
                rel="noopener noreferrer"
                className="group/tx inline-flex items-center gap-0.5 font-bold"
              >
                <span className="group-hover/tx:underline">
                  {shortHash(status.hash)}
                </span>
                <ArrowUpRightIcon className="size-3 shrink-0" />
              </a>
            ) : (
              <span className="font-bold">{status.msg}</span>
            )}
          </p>
        )}
      </CardContent>
    </Card>
  )
}

export default VaultCard