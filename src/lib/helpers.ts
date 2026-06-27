import { formatUnits } from "viem"

const numberFmt = new Intl.NumberFormat("en-US", { maximumFractionDigits: 4 })

/** Saldo (bigint, `decimals` desimal) → string dengan pemisah ribuan, mis. "1,000,000". */
export const formatAmount = (value: bigint | undefined, decimals: number) =>
  numberFmt.format(Number(formatUnits(value ?? 0n, decimals)))

/** Sisakan angka + satu titik desimal (nilai mentah untuk state input). */
export const cleanNumeric = (s: string) => {
  const cleaned = s.replace(/[^\d.]/g, "")
  const parts = cleaned.split(".")
  return parts.length > 2 ? `${parts[0]}.${parts.slice(1).join("")}` : cleaned
}

/** Pemisah ribuan untuk tampilan input, mis. "1000000" → "1,000,000". */
export const groupDigits = (raw: string) => {
  if (!raw) return ""
  const [int, dec] = raw.split(".")
  const grouped = (int || "0").replace(/\B(?=(\d{3})+(?!\d))/g, ",")
  return dec === undefined ? grouped : `${grouped}.${dec}`
}

/** Singkat hash tx: "0x1234ab…cd9f01". */
export const shortHash = (h?: string) =>
  h ? `${h.slice(0, 10)}…${h.slice(-6)}` : ""

/** Ambil pesan error ringkas dari error wagmi/viem. */
export const shortError = (e: unknown) => {
  const x = e as { shortMessage?: string; message?: string } | null | undefined
  return x?.shortMessage ?? x?.message?.split("\n")[0] ?? "error"
}