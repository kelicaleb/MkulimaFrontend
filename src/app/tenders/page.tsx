"use client"


import React, {useState, useEffect } from 'react'
import Navbar from "@/components/Navbar";
import axios from 'axios'

interface Tender{
    id:number, 
    lender_id:number, 
    title:string, 
    budget:number, 
    deadline:string, 
    category:string,    
    description:string 

}

const PALETTE = [
  {
    chip: "bg-emerald-500/10 text-emerald-700 ring-emerald-500/20 dark:bg-emerald-400/10 dark:text-emerald-300 dark:ring-emerald-400/20",
    bar: "bg-emerald-500",
    dot: "bg-emerald-500",
    glow: "shadow-[0_0_0_3px_rgba(16,185,129,0.14)]",
  },
  {
    chip: "bg-cyan-500/10 text-cyan-700 ring-cyan-500/20 dark:bg-cyan-400/10 dark:text-cyan-300 dark:ring-cyan-400/20",
    bar: "bg-cyan-500",
    dot: "bg-cyan-500",
    glow: "shadow-[0_0_0_3px_rgba(6,182,212,0.14)]",
  },
  {
    chip: "bg-indigo-500/10 text-indigo-700 ring-indigo-500/20 dark:bg-indigo-400/10 dark:text-indigo-300 dark:ring-indigo-400/20",
    bar: "bg-indigo-500",
    dot: "bg-indigo-500",
    glow: "shadow-[0_0_0_3px_rgba(99,102,241,0.14)]",
  },
  {
    chip: "bg-amber-500/10 text-amber-700 ring-amber-500/20 dark:bg-amber-400/10 dark:text-amber-300 dark:ring-amber-400/20",
    bar: "bg-amber-500",
    dot: "bg-amber-500",
    glow: "shadow-[0_0_0_3px_rgba(245,158,11,0.14)]",
  },
  {
    chip: "bg-rose-500/10 text-rose-700 ring-rose-500/20 dark:bg-rose-400/10 dark:text-rose-300 dark:ring-rose-400/20",
    bar: "bg-rose-500",
    dot: "bg-rose-500",
    glow: "shadow-[0_0_0_3px_rgba(244,63,94,0.14)]",
  },
  {
    chip: "bg-teal-500/10 text-teal-700 ring-teal-500/20 dark:bg-teal-400/10 dark:text-teal-300 dark:ring-teal-400/20",
    bar: "bg-teal-500",
    dot: "bg-teal-500",
    glow: "shadow-[0_0_0_3px_rgba(20,184,166,0.14)]",
  },
]

function categoryStyle(category: string) {
  let hash = 0
  const value = category || "Uncategorised"
  for (let index = 0; index < value.length; index += 1) {
    hash = (hash * 31 + value.charCodeAt(index)) >>> 0
  }
  return PALETTE[hash % PALETTE.length]
}

function money(value: number) {
  const amount = Number(value)
  if (!Number.isFinite(amount)) return "KSh ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â"
  if (amount >= 1_000_000_000) return `KSh ${(amount / 1_000_000_000).toFixed(2)}B`
  if (amount >= 1_000_000) return `KSh ${(amount / 1_000_000).toFixed(2)}M`
  if (amount >= 1_000) return `KSh ${(amount / 1_000).toFixed(1)}K`
  return `KSh ${Math.round(amount).toLocaleString()}`
}

function formatDeadline(value: string) {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return "No deadline"
  return date.toLocaleDateString("en-KE", { day: "2-digit", month: "short", year: "numeric" })
}

const GLASS_CARD =
  "border border-white/60 bg-[linear-gradient(170deg,rgba(255,255,255,0.82)_0%,rgba(255,255,255,0.5)_100%)] shadow-[inset_0_1px_0_rgba(255,255,255,0.95),0_18px_44px_-22px_rgba(6,78,59,0.35)] backdrop-blur-2xl backdrop-saturate-150 dark:border-white/10 dark:bg-[linear-gradient(170deg,rgba(24,36,31,0.85)_0%,rgba(10,17,14,0.7)_100%)] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.14),0_18px_48px_-20px_rgba(0,0,0,0.8)]"

const GLASS_PANEL =
  "border border-white/60 bg-[linear-gradient(180deg,rgba(255,255,255,0.82)_0%,rgba(255,255,255,0.55)_100%)] shadow-[inset_0_1px_0_rgba(255,255,255,0.95),0_16px_40px_-16px_rgba(6,78,59,0.35)] backdrop-blur-2xl backdrop-saturate-150 dark:border-white/10 dark:bg-[linear-gradient(180deg,rgba(24,36,31,0.9)_0%,rgba(10,17,14,0.85)_100%)] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.12),0_18px_44px_-16px_rgba(0,0,0,0.8)]"

const APPLICATION_INPUT =
  "w-full rounded-2xl border border-white/60 bg-[linear-gradient(180deg,rgba(255,255,255,0.92)_0%,rgba(255,255,255,0.7)_100%)] px-4 py-3 text-sm text-slate-900 shadow-[inset_0_1px_0_rgba(255,255,255,0.95),inset_0_-1px_0_rgba(0,0,0,0.04),0_8px_18px_-12px_rgba(6,78,59,0.3)] outline-none transition placeholder:text-slate-400 focus:border-emerald-500/70 focus:shadow-[0_0_0_2px_rgba(16,185,129,0.22)] dark:border-white/15 dark:bg-[linear-gradient(180deg,rgba(255,255,255,0.12)_0%,rgba(255,255,255,0.05)_100%)] dark:text-white dark:placeholder:text-slate-400 dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.12),inset_0_-1px_0_rgba(0,0,0,0.25),0_10px_22px_-14px_rgba(0,0,0,0.6)] dark:focus:border-emerald-400/60 dark:focus:shadow-[0_0_0_2px_rgba(52,211,153,0.18)]"

const APPLY_BUTTON =
  "group relative w-full overflow-hidden rounded-2xl border border-white/50 bg-[linear-gradient(180deg,rgba(52,211,153,0.92)_0%,rgba(5,150,105,0.95)_100%)] px-4 py-3 text-sm font-semibold text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.55),0_10px_24px_-12px_rgba(5,150,105,0.6)] transition duration-200 hover:-translate-y-0.5 hover:brightness-110 focus:outline-none focus:ring-2 focus:ring-emerald-400/40 sm:w-auto sm:min-w-[11rem] dark:border-white/20"



export default function Tenders(){
    const [applications, setApplications ] = useState<Tender[]>([])
    const [tenderId, setTenderId] = useState<string>('')
    const [company, setCompany ] = useState<string>('')
    const [bidAmount, setBidAmount ] = useState<number>(0)
    const [file, setFile ] = useState<File | null>(null)
    const [notice, setNotice ] = useState<{ type: "success" | "error"; message: string } | null>(null)
    const [control, setControl ] = useState(false)
    const [expandedTender, setExpandedTender] = useState<number | null>(null)
    const [search, setSearch ] = useState<string>('')
    const [category, setCategory] = useState<string>('')

    const handleApply = async(data:Tender) => { 
        console.log("I have been invocked", data)
        if (Number(bidAmount) > Number(data.budget || 0)) {
            setNotice({ type: "error", message: "Cannot bid greater than budget" })
            setTimeout(() => setNotice(null), 5000)
            return
        }
        try{ 
            const user_id = localStorage.getItem("user_id")
            const form = new FormData() 
            form.append("tender_id", String(data.id))
            form.append("user_id", user_id ?? "")
            form.append("company_name", company)
            form.append("bid_amount", String(bidAmount))
            form.append("proposal_file", file ?? "")



            const res = await axios.post(`${process.env.NEXT_PUBLIC_BACKEND_URL}/tenderapplication/createTenderApplication/${user_id}`,  
              form
            )
            console.log("Successfully posted", res)
            setNotice({ type: "success", message: "Tender application submitted successfully." })
            setTimeout(() => setNotice(null), 4000)
            setControl(!control)
        }
        catch(err){ 
            console.error("Failed to bid for tender", err)
            let message = "Failed to apply tender. Please try again."
            if (axios.isAxiosError(err)) {
                if (err.response?.status === 400) {
                    message = err.response.data?.message || "Cannot bid greater than budget"
                } else if (err.response?.status === 500) {
                    message = err.response.data?.message || "Internal server error"
                }
            }
            setNotice({ type: "error", message })
            setTimeout(() => setNotice(null), 5000)
        }
    }

  


    useEffect(() => { 
        if(localStorage.getItem("user_id") == "null"){ 
            window.location.href = "/login"
        }
        setControl(!control)
    },[])
    useEffect(() => { 
        const fetchData = async()=> { 
            try{
                const user_id = localStorage.getItem("user_id") 
                const res = await axios.get(`${process.env.NEXT_PUBLIC_BACKEND_URL}/tender/availableTenders/${user_id}`)
               const searchedItems = res.data.filter((data:Tender) => { 
                    if (!search && !category) return true
                        return (search && data && data.title && data.title.toLowerCase().includes(search.toLowerCase())) ||
                        (category && data && data.category && data.category.toLowerCase().includes(category.toLowerCase()))
                })
                setApplications(searchedItems)
                console.log("This is the value of categories", category)
            }
            catch(err){ 
                console.error("Failed to fecth tenders", err)
            }
        }
        fetchData()
    },[search, category,  control] )
 

    const totalBudget = applications.reduce((sum, tender) => sum + Number(tender.budget || 0), 0)
    const averageBudget = applications.length > 0 ? totalBudget / applications.length : 0
    const maxBudget = Math.max(...applications.map((tender) => Number(tender.budget || 0)), 1)

    const categoryStats = Object.entries(
        applications.reduce<Record<string, { count: number; total: number }>>((acc, tender) => {
            const key = tender.category || "Uncategorised"
            acc[key] ??= { count: 0, total: 0 }
            acc[key].count += 1
            acc[key].total += Number(tender.budget || 0)
            return acc
        }, {})
    )
        .map(([category, value]) => ({
            category,
            ...value,
            share: totalBudget > 0 ? (value.total / totalBudget) * 100 : 0,
        }))
        .sort((a, b) => b.total - a.total)

    const topTenders = [...applications]
        .sort((a, b) => Number(b.budget || 0) - Number(a.budget || 0))
        .slice(0, 3)

    return(
        <>
        <Navbar/>
        {notice && (
            <div
                role="alert"
                aria-live="assertive"
                className={`fixed right-4 top-4 z-50 flex w-[calc(100%-2rem)] max-w-sm items-start gap-3 overflow-hidden rounded-2xl border p-4 shadow-[0_18px_45px_-18px_rgba(6,78,59,0.55)] backdrop-blur-2xl backdrop-saturate-150 ${
                    notice.type === "success"
                        ? "border-emerald-300/60 bg-[linear-gradient(180deg,rgba(236,253,245,0.95)_0%,rgba(209,250,229,0.88)_100%)] text-emerald-950 dark:border-emerald-400/30 dark:bg-[linear-gradient(180deg,rgba(6,60,42,0.94)_0%,rgba(6,95,70,0.6)_100%)] dark:text-emerald-50"
                        : "border-red-300/60 bg-[linear-gradient(180deg,rgba(254,242,242,0.95)_0%,rgba(254,226,226,0.88)_100%)] text-red-900 dark:border-red-400/30 dark:bg-[linear-gradient(180deg,rgba(69,10,10,0.94)_0%,rgba(127,29,29,0.6)_100%)] dark:text-red-50"
                }`}
            >
                <span aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-px bg-white/90 dark:bg-white/20" />
                <span className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full ${notice.type === "success" ? "bg-emerald-600" : "bg-red-600"}`}>
                    <span className="text-[11px] font-bold text-white">{notice.type === "success" ? "ÃƒÆ’Ã‚Â¢Ãƒâ€¦Ã¢â‚¬Å“ÃƒÂ¢Ã¢â€šÂ¬Ã…â€œ" : "!"}</span>
                </span>
                <p className="min-w-0 flex-1 text-sm font-medium">{notice.message}</p>
                <button
                    type="button"
                    onClick={() => setNotice(null)}
                    aria-label="Dismiss notification"
                    className="shrink-0 rounded-full p-1 opacity-60 transition hover:bg-white/60 hover:opacity-100 dark:hover:bg-white/10"
                >
                    <svg viewBox="0 0 20 20" fill="none" className="h-4 w-4">
                        <path d="M5 5l10 10M15 5L5 15" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
                    </svg>
                </button>
            </div>
        )}
        <div className="relative min-h-screen overflow-hidden">
            <div aria-hidden className="pointer-events-none fixed inset-0 -z-10">
                <div className="absolute inset-0 bg-gradient-to-b from-emerald-50/80 via-[#f5f7f3] to-[#f5f7f3] dark:from-emerald-950/30 dark:via-[#070d0a] dark:to-[#070d0a]" />
                <div className="absolute inset-0 opacity-[0.35] [background-image:linear-gradient(to_right,rgba(16,185,129,0.12)_1px,transparent_1px),linear-gradient(to_bottom,rgba(16,185,129,0.12)_1px,transparent_1px)] [background-size:56px_56px] [mask-image:radial-gradient(ellipse_80%_60%_at_50%_0%,#000_40%,transparent_100%)] dark:opacity-[0.16]" />
                <div className="absolute -left-24 top-10 h-80 w-80 animate-pulse rounded-full bg-emerald-400/25 blur-3xl [animation-duration:14s] dark:bg-emerald-500/15" />
                <div className="absolute -right-20 top-32 h-96 w-96 animate-pulse rounded-full bg-teal-300/25 blur-3xl [animation-duration:18s] dark:bg-teal-500/10" />
                <div className="absolute left-1/2 top-0 h-72 w-72 -translate-x-1/2 animate-pulse rounded-full bg-lime-300/20 blur-3xl [animation-duration:22s] dark:bg-lime-400/10" />
            </div>

            <main className="relative w-full px-4 pb-20 pt-28 sm:px-6 lg:px-8 sm:pt-32">
                <section className={`relative overflow-hidden rounded-[2rem] p-6 sm:p-10 ${GLASS_PANEL}`}>
                    <span aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-px bg-white/90 dark:bg-white/20" />
                    <span aria-hidden className="pointer-events-none absolute -right-24 -top-24 h-64 w-64 rounded-full bg-emerald-400/20 blur-3xl dark:bg-emerald-500/15" />
                    <span aria-hidden className="pointer-events-none absolute -bottom-24 left-1/4 h-56 w-56 rounded-full bg-cyan-300/20 blur-3xl dark:bg-cyan-500/10" />

                    <div className="relative">
                        <span className="inline-flex items-center gap-2 rounded-full border border-emerald-500/20 bg-emerald-500/10 px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.18em] text-emerald-700 dark:border-emerald-400/20 dark:text-emerald-300">
                            <span className="relative flex h-1.5 w-1.5">
                                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-500 opacity-75" />
                                <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-emerald-500" />
                            </span>
                            Live tender marketplace
                        </span>
                       

                        <div className="mt-6 flex flex-col gap-7 lg:flex-row lg:items-end lg:justify-between">
                            <div className="max-w-2xl">
                                <h1 className="text-balance text-3xl font-bold leading-[1.08] tracking-tight text-stone-900 sm:text-4xl md:text-5xl dark:text-white">
                                    Opportunities{" "}
                                    <span className="bg-gradient-to-r from-emerald-600 via-emerald-500 to-lime-500 bg-clip-text text-transparent dark:from-emerald-300 dark:via-emerald-400 dark:to-lime-300">
                                        worth funding.
                                    </span>
                                </h1>
                                <p className="mt-4 max-w-xl text-pretty text-sm leading-relaxed text-stone-600 sm:text-base dark:text-stone-300">
                                    A live view of every tender on MIZANI. Compare capital, categories and deadlines
                                    before you deploy.
                                </p>
                            </div>

                            <div className="flex flex-wrap gap-2.5">
                                <div className="rounded-2xl border border-white/60 bg-white/50 px-4 py-3 backdrop-blur-xl dark:border-white/10 dark:bg-white/5">
                                    <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-stone-400 dark:text-stone-500">Open tenders</p>
                                    <p className="mt-1 text-xl font-bold tracking-tight text-stone-900 dark:text-white">{applications.length}</p>
                                </div>
                                <div className="rounded-2xl border border-white/60 bg-white/50 px-4 py-3 backdrop-blur-xl dark:border-white/10 dark:bg-white/5">
                                    <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-stone-400 dark:text-stone-500">Capital tracked</p>
                                    <p className="mt-1 text-xl font-bold tracking-tight text-stone-900 dark:text-white">{money(totalBudget)}</p>
                                </div>
                                <div className="rounded-2xl border border-white/60 bg-white/50 px-4 py-3 backdrop-blur-xl dark:border-white/10 dark:bg-white/5">
                                    <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-stone-400 dark:text-stone-500">Sectors</p>
                                    <p className="mt-1 text-xl font-bold tracking-tight text-stone-900 dark:text-white">{categoryStats.length}</p>
                                </div>
                            </div>
                        </div>
                    </div>
                </section>

                <section className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
                    {[
                        { label: "Open tenders", value: String(applications.length), hint: "Published listings" },
                        { label: "Capital tracked", value: money(totalBudget), hint: "Across all tenders" },
                        { label: "Average ticket", value: money(averageBudget), hint: "Per tender" },
                        { label: "Category mix", value: String(categoryStats.length), hint: "Sectors in play" },
                    ].map((stat) => (
                        <div key={stat.label} className={`relative overflow-hidden rounded-2xl p-4 ${GLASS_PANEL}`}>
                            <span aria-hidden className="pointer-events-none absolute inset-x-4 top-0 h-px bg-gradient-to-r from-transparent via-white/90 to-transparent dark:via-white/25" />
                            <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-stone-400 dark:text-stone-500">{stat.label}</p>
                            <p className="mt-1.5 truncate text-lg font-bold tracking-tight text-stone-900 sm:text-xl dark:text-white">{stat.value}</p>
                            <p className="mt-0.5 text-[11px] text-stone-500 dark:text-stone-400">{stat.hint}</p>
                        </div>
                    ))}
                </section>

                <section className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-12">
                    <div className={`relative overflow-hidden rounded-3xl p-5 lg:col-span-5 ${GLASS_CARD}`}>
                        <span aria-hidden className="pointer-events-none absolute inset-x-5 top-0 h-px bg-gradient-to-r from-transparent via-white/90 to-transparent dark:via-white/25" />
                        <div className="flex items-start justify-between gap-2">
                            <div>
                                <h2 className="text-sm font-semibold text-stone-900 dark:text-white">Category mix</h2>
                                <p className="mt-0.5 text-xs text-stone-500 dark:text-stone-400">Capital share by sector</p>
                            </div>
                            <span className="rounded-full border border-white/60 bg-white/50 px-2.5 py-1 text-[10px] font-semibold text-stone-500 dark:border-white/10 dark:bg-white/5 dark:text-stone-300">
                                {categoryStats.length} sectors
                            </span>
                        </div>

                        <ul className="mt-4 space-y-3">
                            {categoryStats.length === 0 && (
                                <li className="rounded-2xl bg-white/40 px-4 py-6 text-center text-xs text-stone-500 dark:bg-white/5 dark:text-stone-400">
                                    No category data yet
                                </li>
                            )}
                            {categoryStats.slice(0, 6).map((stat) => {
                                const style = categoryStyle(stat.category)
                                return (
                                    <li key={stat.category}>
                                        <div className="flex items-center justify-between gap-2">
                                            <span className="flex min-w-0 items-center gap-2">
                                                <span className={`h-2 w-2 shrink-0 rounded-full ${style.dot}`} />
                                                <span className="truncate text-xs font-medium text-stone-700 dark:text-stone-200">{stat.category}</span>
                                            </span>
                                            <span className="shrink-0 text-xs font-semibold text-stone-900 dark:text-white">{money(stat.total)}</span>
                                        </div>
                                        <div className="mt-1.5 flex items-center gap-2">
                                            <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-stone-900/5 dark:bg-white/10">
                                                <span className={`block h-full rounded-full ${style.bar}`} style={{ width: `${Math.max(stat.share, 2)}%` }} />
                                            </span>
                                            <span className="w-9 text-right text-[10px] font-medium text-stone-400 dark:text-stone-500">{stat.share.toFixed(0)}%</span>
                                        </div>
                                    </li>
                                )
                            })}
                        </ul>
                    </div>

                    <div className={`relative overflow-hidden rounded-3xl p-5 lg:col-span-7 ${GLASS_CARD}`}>
                        <span aria-hidden className="pointer-events-none absolute inset-x-5 top-0 h-px bg-gradient-to-r from-transparent via-white/90 to-transparent dark:via-white/25" />
                        <div className="flex items-start justify-between gap-2">
                            <div>
                                <h2 className="text-sm font-semibold text-stone-900 dark:text-white">Largest opportunities</h2>
                                <p className="mt-0.5 text-xs text-stone-500 dark:text-stone-400">Top budgets on the board</p>
                            </div>
                            <span className="rounded-full border border-white/60 bg-white/50 px-2.5 py-1 text-[10px] font-semibold text-stone-500 dark:border-white/10 dark:bg-white/5 dark:text-stone-300">
                                Top {topTenders.length}
                            </span>
                        </div>

                        <ul className="mt-4 space-y-3">
                            {topTenders.length === 0 && (
                                <li className="rounded-2xl bg-white/40 px-4 py-6 text-center text-xs text-stone-500 dark:bg-white/5 dark:text-stone-400">
                                    No tenders published yet
                                </li>
                            )}
                            {topTenders.map((tender, index) => {
                                const style = categoryStyle(tender.category)
                                const width = (Number(tender.budget || 0) / maxBudget) * 100
                                return (
                                    <li key={tender.id}>
                                        <div className="flex items-center gap-3">
                                            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-white/60 bg-white/50 text-[11px] font-bold text-stone-500 dark:border-white/10 dark:bg-white/5 dark:text-stone-300">
                                                {index + 1}
                                            </span>
                                            <div className="min-w-0 flex-1">
                                                <div className="flex items-baseline justify-between gap-2">
                                                    <p className="truncate text-xs font-semibold text-stone-800 dark:text-stone-100">{tender.title}</p>
                                                    <p className="shrink-0 text-xs font-semibold text-stone-900 dark:text-white">{money(Number(tender.budget))}</p>
                                                </div>
                                                <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-stone-900/5 dark:bg-white/10">
                                                    <span className={`block h-full rounded-full ${style.bar}`} style={{ width: `${Math.max(width, 3)}%` }} />
                                                </div>
                                            </div>
                                        </div>
                                    </li>
                                )
                            })}
                        </ul>
                    </div>
                </section>

                <section className="mt-8">
                    <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
                        <div>
                            <h2 className="text-xl font-bold tracking-tight text-stone-900 sm:text-2xl dark:text-white">Opportunity feed</h2>
                            <p className="mt-1 text-sm text-stone-500 dark:text-stone-400">Open a tender to view its details and apply.</p>
                        </div>
                        <div className="flex w-full flex-wrap items-center gap-2.5 lg:w-auto lg:justify-end">
                            <span className="inline-flex items-center gap-2 pr-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-stone-500 dark:text-stone-400">
                                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden>
                                    <path d="M4 5h16" />
                                    <path d="M7 12h10" />
                                    <path d="M10 19h4" />
                                </svg>
                                Filters
                            </span>
                            <label className="group relative block w-full sm:w-56">
                                <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-400 transition-colors group-focus-within:text-emerald-500 dark:text-stone-500 dark:group-focus-within:text-emerald-400">
                                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4">
                                        <circle cx="11" cy="11" r="7" />
                                        <path d="m21 21-4.3-4.3" />
                                    </svg>
                                </span>
                                <input
                                    type="text"
                                    placeholder="Search tenders..."
                                    value={search}
                                    onChange={e => setSearch(e.target.value)}
                                    className="w-full min-w-0 rounded-xl border border-white/60 bg-white/50 py-2.5 pl-10 pr-4 text-sm text-stone-700 shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_10px_24px_-16px_rgba(6,78,59,0.4)] outline-none backdrop-blur-xl transition placeholder:text-stone-400 focus:border-emerald-500/70 focus:bg-white/70 focus:shadow-[0_0_0_2px_rgba(16,185,129,0.22)] dark:border-white/10 dark:bg-white/5 dark:text-white dark:placeholder:text-stone-400 dark:focus:border-emerald-400/60 dark:focus:bg-white/10 dark:focus:shadow-[0_0_0_2px_rgba(52,211,153,0.18)]"
                                />
                            </label>
                            <label className="group relative block min-w-[12rem] flex-1 sm:max-w-[14rem]">
                                <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-400 transition-colors group-focus-within:text-emerald-500 dark:text-stone-500 dark:group-focus-within:text-emerald-400">
                                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4" aria-hidden>
                                        <path d="M3 7h18" />
                                        <path d="M6 12h12" />
                                        <path d="M9 17h6" />
                                    </svg>
                                </span>
                                <select
                                    value={category}
                                    onChange={e => setCategory(e.target.value)}
                                    className="w-full appearance-none rounded-xl border border-white/60 bg-white/50 py-2.5 pl-10 pr-10 text-sm text-stone-700 shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_10px_24px_-16px_rgba(6,78,59,0.4)] outline-none backdrop-blur-xl transition focus:border-emerald-500/70 focus:bg-white/70 focus:shadow-[0_0_0_2px_rgba(16,185,129,0.22)] dark:border-white/10 dark:bg-white/5 dark:text-white dark:focus:border-emerald-400/60 dark:focus:bg-white/10 dark:focus:shadow-[0_0_0_2px_rgba(52,211,153,0.18)]"
                                >
                                    <option value="" className="bg-white text-stone-900 dark:bg-[#101a16] dark:text-white">All categories</option>
                                    <option value="BuildingConstruction" className="bg-white text-stone-900 dark:bg-[#101a16] dark:text-white">Building Construction</option>
                                    <option value="Software" className="bg-white text-stone-900 dark:bg-[#101a16] dark:text-white">Software</option>
                                </select>
                                <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-stone-400 dark:text-stone-500">
                                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4" aria-hidden>
                                        <path d="m6 9 6 6 6-6" />
                                    </svg>
                                </span>
                            </label>
                            {(search || category) && (
                                <button
                                    type="button"
                                    onClick={() => { setSearch(""); setCategory("") }}
                                    className="text-[11px] font-semibold text-emerald-700 underline decoration-emerald-500/30 underline-offset-2 transition hover:text-emerald-800 dark:text-emerald-300 dark:hover:text-emerald-200"
                                >
                                    Clear
                                </button>
                            )}
                            <span className="inline-flex items-center gap-2 text-[11px] font-semibold text-stone-500 dark:text-stone-400">
                                <span className="relative flex h-1.5 w-1.5">
                                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-500 opacity-75" />
                                    <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-emerald-500" />
                                </span>
                                {applications.length} live
                            </span>
                        </div>
                    </div>

                    {applications.length > 0 && (
                        <div className={`mt-5 overflow-hidden rounded-3xl ${GLASS_PANEL}`}>
                            <div className="overflow-x-auto">
                                <table className="min-w-full text-left text-sm">
                                    <thead className="border-b border-white/60 bg-white/35 text-[11px] font-semibold uppercase tracking-[0.14em] text-stone-500 dark:border-white/10 dark:bg-white/5 dark:text-stone-400">
                                        <tr>
                                            <th className="px-4 py-4 sm:px-6">ID</th>
                                            <th className="px-4 py-4">Title</th>
                                            <th className="px-4 py-4">Category</th>
                                            <th className="px-4 py-4">Budget</th>
                                            <th className="px-4 py-4">Deadline</th>
                                            <th className="px-4 py-4">Lender ID</th>
                                            <th className="px-4 py-4">Description</th>
                                            <th className="px-4 py-4 sm:px-6">Action</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-white/50 dark:divide-white/10">
                                        {applications.map((app) => {
                                            const style = categoryStyle(app.category)
                                            const share = totalBudget > 0 ? (Number(app.budget || 0) / totalBudget) * 100 : 0
                                            const open = expandedTender === app.id
                                            return (
                                                <React.Fragment key={app.id}>
                                                    <tr className="align-top transition-colors hover:bg-white/35 dark:hover:bg-white/5">
                                                        <td className="px-4 py-4 font-semibold text-stone-900 dark:text-white sm:px-6">#{app.id}</td>
                                                        <td className="px-4 py-4 font-semibold text-stone-900 dark:text-white">{app.title}</td>
                                                        <td className="px-4 py-4"><span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider ring-1 ${style.chip}`}><span className={`h-1.5 w-1.5 rounded-full ${style.dot}`} />{app.category || "Uncategorised"}</span></td>
                                                        <td className="px-4 py-4 font-semibold text-stone-900 dark:text-white">{money(Number(app.budget))}</td>
                                                        <td className="px-4 py-4 text-stone-600 dark:text-stone-300">{formatDeadline(app.deadline)}</td>
                                                        <td className="px-4 py-4 text-stone-600 dark:text-stone-300">#{app.lender_id}</td>
                                                        <td className="px-4 py-4 max-w-xs text-xs leading-relaxed text-stone-600 dark:text-stone-300">{app.description || "No description provided."}</td>
                                                        <td className="px-4 py-4 sm:px-6"><button type="button" onClick={() => setExpandedTender(open ? null : app.id)} className="liquid-pill inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-[11px] font-semibold text-stone-700 dark:text-stone-200">{open ? "Close" : "Apply"}<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={`h-3.5 w-3.5 transition-transform ${open ? "rotate-180" : ""}`}><path d="m6 9 6 6 6-6" /></svg></button></td>
                                                    </tr>
                                                    {open && (
                                                        <tr>
                                                            <td colSpan={8} className="bg-white/20 px-4 py-5 dark:bg-white/[0.03] sm:px-6">
                                                                <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                                                                    <div className="lg:col-span-5">
                                                                        <div className="flex items-center justify-between gap-3"><div><h3 className="text-sm font-semibold text-stone-900 dark:text-white">Tender details</h3><p className="mt-0.5 text-xs text-stone-500 dark:text-stone-400">TENDER #{app.id}</p></div><span className="rounded-full border border-white/60 bg-white/50 px-2.5 py-1 text-[10px] font-semibold text-stone-500 dark:border-white/10 dark:bg-white/5 dark:text-stone-300">{share.toFixed(1)}% capital</span></div>
                                                                        <dl className="mt-4">{[{ label: "Category", value: app.category || "Uncategorised" },{ label: "Budget", value: money(Number(app.budget)) },{ label: "Deadline", value: formatDeadline(app.deadline) },{ label: "Lender", value: `#${app.lender_id}` }].map((item) => (<div key={item.label} className="flex items-center justify-between gap-3 border-b border-white/50 py-2.5 last:border-0 dark:border-white/5"><dt className="text-[11px] font-medium uppercase tracking-wider text-stone-400 dark:text-stone-500">{item.label}</dt><dd className="text-right text-xs font-semibold text-stone-800 dark:text-stone-100">{item.value}</dd></div>))}</dl>
                                                                        <div className="mt-4 rounded-2xl border border-white/60 bg-white/40 p-4 dark:border-white/10 dark:bg-white/5"><p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-stone-400 dark:text-stone-500">Scope &amp; requirements</p><p className="mt-2 text-xs leading-relaxed text-stone-600 dark:text-stone-300">{app.description || "No description provided."}</p></div>
                                                                    </div>
                                                                    <div className="lg:col-span-7">
                                                                        <div className="rounded-3xl border border-white/60 bg-white/40 p-5 dark:border-white/10 dark:bg-white/5 sm:p-6">
                                                                            <div className="flex items-center justify-between gap-3"><div><h3 className="text-sm font-semibold text-stone-900 dark:text-white">Apply for this tender</h3><p className="mt-0.5 text-xs text-stone-500 dark:text-stone-400">Complete the details below to submit your application.</p></div><span className={`h-2 w-2 shrink-0 rounded-full ${style.dot}`} /></div>
                                                                            <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
                                                                                <div><label htmlFor={`applicant-company-${app.id}`} className="mb-1.5 block text-xs font-medium text-stone-700 dark:text-stone-200">Company Name</label><input id={`applicant-company-${app.id}`} type="text" placeholder="Your company name" className={APPLICATION_INPUT} value={company} onChange={e => setCompany(e.target.value)} /></div>
                                                                                <div><label htmlFor={`applicant-bid-${app.id}`} className="mb-1.5 block text-xs font-medium text-stone-700 dark:text-stone-200">Bid Amount</label><div className="relative"><span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-xs font-semibold text-stone-400 dark:text-stone-500">KSh</span><input id={`applicant-bid-${app.id}`} type="number" placeholder="0" className={`${APPLICATION_INPUT} pl-12 ${bidAmount > Number(app.budget || 0) ? "border-red-400/70 focus:border-red-500/70 focus:shadow-[0_0_0_2px_rgba(239,68,68,0.22)] dark:border-red-400/50 dark:focus:border-red-400/70 dark:focus:shadow-[0_0_0_2px_rgba(248,113,113,0.18)]" : ""}`} value={bidAmount} onChange={e => setBidAmount(Number(e.target.value))} /></div>{bidAmount > Number(app.budget || 0) && (<div className="mt-2 flex items-start gap-2 rounded-xl border border-red-300/60 bg-red-50/80 px-3 py-2 text-[11px] font-medium text-red-700 dark:border-red-400/30 dark:bg-red-500/10 dark:text-red-300"><svg viewBox="0 0 20 20" fill="none" className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden><circle cx="10" cy="10" r="8" stroke="currentColor" strokeWidth="1.6" /><path d="M10 6v4.5M10 13.5h.01" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg><span>Bid amount cannot exceed the tender budget ({money(Number(app.budget))}).</span></div>)}</div>
                                                                                <div className="sm:col-span-2"><label htmlFor={`applicant-proposal-${app.id}`} className="mb-1.5 block text-xs font-medium text-stone-700 dark:text-stone-200">Proposal file</label><div className="relative"><label htmlFor={`applicant-proposal-${app.id}`} className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-emerald-400/50 bg-white/40 px-4 py-6 text-center transition hover:border-emerald-500/70 hover:bg-white/60 dark:border-emerald-400/20 dark:bg-white/5 dark:hover:border-emerald-400/40 dark:hover:bg-white/10"><span className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/60 bg-white/60 text-emerald-600 dark:border-white/10 dark:bg-white/10 dark:text-emerald-300"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4"><path d="M12 16V4m0 0L7.5 8.5M12 4l4.5 4.5" /><path d="M4 16v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2" /></svg></span><span className="max-w-full truncate text-xs font-medium text-stone-600 dark:text-stone-300">{file ? file.name : "Click to upload your proposal"}</span><span className="text-[10px] text-stone-400 dark:text-stone-500">{file ? `${(file.size / 1024).toFixed(0)} KB - Click to replace` : "PDF, DOC or DOCX"}</span></label><input id={`applicant-proposal-${app.id}`} type="file" accept=".pdf,.doc,.docx" className="absolute inset-0 h-full w-full cursor-pointer opacity-0" onChange={e => setFile(e.target.files?.[0]|| null)} /></div></div>
                                                                            </div>
                                                                             <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-white/60 pt-5 dark:border-white/10"><p className="max-w-xs text-[11px] leading-relaxed text-stone-500 dark:text-stone-400">Your application details will be shared with the lender for review.</p>
                                                                             <button type="button" onClick={() => handleApply(app)} className={APPLY_BUTTON}><span aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-1/2 bg-[linear-gradient(180deg,rgba(255,255,255,0.35)_0%,rgba(255,255,255,0)_100%)]" />
                                                                             <span className="relative">Apply Tender</span>
                                                                             </button>
                                                                            </div>
                                                                        </div>
                                                                    </div>
                                                                </div>
                                                            </td>
                                                        </tr>
                                                    )}
                                                </React.Fragment>
                                            )
                                        })}
                                    </tbody>
                                </table>
                            </div>
                        </div>

                    )}
                    {applications.length === 0 && (
                        <div className={`mt-5 flex flex-col items-center justify-center rounded-3xl px-6 py-16 text-center ${GLASS_PANEL}`}>
                            <span className="flex h-14 w-14 items-center justify-center rounded-2xl border border-white/60 bg-white/50 text-emerald-600 shadow-[inset_0_1px_0_rgba(255,255,255,0.9)] dark:border-white/10 dark:bg-white/5 dark:text-emerald-300">
                                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className="h-7 w-7">
                                    <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8Z" />
                                    <path d="M14 3v5h5" />
                                    <path d="M9 13h6M9 17h4" />
                                </svg>
                            </span>
                            <p className="mt-4 text-sm font-semibold text-stone-800 dark:text-stone-100">
                                {search || category ? "No matching tenders" : "No tenders published yet"}
                            </p>
                            <p className="mt-1 max-w-sm text-xs leading-relaxed text-stone-500 dark:text-stone-400">
                                {search || category
                                    ? "Try a different search term or category filter."
                                    : "New opportunities will appear here as soon as they are listed. Check back shortly."}
                            </p>
                            {(search || category) && (
                                <button
                                    type="button"
                                    onClick={() => { setSearch(""); setCategory("") }}
                                    className="mt-4 rounded-full border border-emerald-500/20 bg-emerald-500/10 px-4 py-2 text-[11px] font-semibold text-emerald-700 transition hover:bg-emerald-500/15 dark:border-emerald-400/20 dark:bg-emerald-400/10 dark:text-emerald-300"
                                >
                                    Clear filters
                                </button>
                            )}
                        </div>
                    )}
                </section>

                <footer className="mt-10 flex flex-col gap-1 border-t border-white/60 px-1 pt-5 text-[11px] text-stone-400 sm:flex-row sm:items-center sm:justify-between dark:border-white/10 dark:text-stone-500">
                    <p>© MIZANI — Turning procurement data into commercial advantage.</p>
                    <p>
                        {applications.length} tenders · {money(totalBudget)} tracked
                    </p>
                </footer>
            </main>
        </div>
        </>
    )
}
