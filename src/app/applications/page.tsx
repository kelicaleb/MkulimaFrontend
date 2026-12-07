"use client"

import {useState, useEffect } from 'react'
import axios from 'axios'
import Navbar from "@/components/Navbar";



interface TenderApplication{ 
       tender_id:number,
       user_id:number,
       company_name:string, 
       bid_amount:number,
       proposal_file:string,
       status:string,
       applied_at:string, 
       lender_id:number, 
       title:string, 
       budget:number,
       deadline:string, 
       created_at:string,
       category:string,
       description:string

}

function money(value: number) {
  const amount = Number(value)
  if (!Number.isFinite(amount)) return "KSh —"
  if (amount >= 1_000_000_000) return `KSh ${(amount / 1_000_000_000).toFixed(2)}B`
  if (amount >= 1_000_000) return `KSh ${(amount / 1_000_000).toFixed(2)}M`
  if (amount >= 1_000) return `KSh ${(amount / 1_000).toFixed(1)}K`
  return `KSh ${Math.round(amount).toLocaleString()}`
}

function displayDate(value: string) {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return "—"
  return date.toLocaleDateString("en-KE", { day: "2-digit", month: "short", year: "numeric" })
}

function statusStyle(status: string) {
  const value = (status || "").toLowerCase()
  if (value.includes("approv") || value.includes("accept") || value.includes("success")) {
    return "bg-emerald-500/10 text-emerald-700 ring-emerald-500/20 dark:bg-emerald-400/10 dark:text-emerald-300 dark:ring-emerald-400/20"
  }
  if (value.includes("reject") || value.includes("declin") || value.includes("fail")) {
    return "bg-rose-500/10 text-rose-700 ring-rose-500/20 dark:bg-rose-400/10 dark:text-rose-300 dark:ring-rose-400/20"
  }
  if (value.includes("review") || value.includes("pend")) {
    return "bg-amber-500/10 text-amber-700 ring-amber-500/20 dark:bg-amber-400/10 dark:text-amber-300 dark:ring-amber-400/20"
  }
  return "bg-cyan-500/10 text-cyan-700 ring-cyan-500/20 dark:bg-cyan-400/10 dark:text-cyan-300 dark:ring-cyan-400/20"
}

function bidTone(percentage: number) {
  if (percentage > 100) return "bg-gradient-to-r from-rose-500 to-red-400"
  if (percentage >= 80) return "bg-gradient-to-r from-amber-500 to-orange-400"
  if (percentage >= 50) return "bg-gradient-to-r from-cyan-500 to-teal-400"
  return "bg-gradient-to-r from-emerald-500 to-lime-400"
}


export default function applications(){
    const [data, setData ] = useState<TenderApplication[]>([])
    const [search, setSearch] = useState<string>('')
    const [status, setStatus ] = useState<string>('')
    useEffect(() => { 
        const fetchData = async() => {
            const user_id = localStorage.getItem("user_id") 
            try{ 
               const res =  await axios.get(`${process.env.NEXT_PUBLIC_BACKEND_URL}/tenderapplication/getapplications/${user_id}`)
               console.log("this is the res.data", res.data)
               const searchedItems = res.data.filter((data:TenderApplication) => { 
                if(!search && !status) return true 
                return (search && data && data.title && data.title.toLowerCase().includes(search))
                || (status && data && data.status && data.status.toLowerCase().includes(status.toLowerCase()))
                
               })
               setData(searchedItems)
               console.log("this is the search", search)
            }
            catch(err){ 
                console.error("Failed to fetch tender applications", err)
            }
        }
        fetchData()
    }, [search, status])

    const totalBid = data.reduce((sum, item) => sum + Number(item.bid_amount || 0), 0)
    const avgBid = data.length > 0 ? totalBid / data.length : 0
    const categories = new Set(data.map((item) => item.category || "Uncategorised")).size
    const pending = data.filter((item) => (item.status || "").toLowerCase().includes("pend")).length
    const proposals = data.filter((item) => Boolean(item.proposal_file)).length
    const earliestApplied = data.length > 0 ? displayDate([...data].map((item) => item.applied_at).sort()[0]) : "—"
    const nearestDeadline = data.length > 0 ? displayDate([...data].map((item) => item.deadline).sort()[0]) : "—"
    const categoryStats = Array.from(new Set(data.map((item) => item.category || "Uncategorised"))).slice(0, 6).map((category) => {
        const categoryTotal = data.filter((item) => (item.category || "Uncategorised") === category).reduce((sum, item) => sum + Number(item.bid_amount || 0), 0)
        const share = totalBid > 0 ? (categoryTotal / totalBid) * 100 : 0
        return { category, categoryTotal, share }
    })
    const statusStats = Array.from(new Set(data.map((item) => item.status || "Unknown"))).slice(0, 6).map((status) => ({
        status,
        count: data.filter((item) => (item.status || "Unknown") === status).length,
    }))

    return(
        <>
        <Navbar/>
        <div className="relative min-h-screen overflow-hidden">
            <div aria-hidden className="pointer-events-none fixed inset-0 -z-10">
                <div className="absolute inset-0 bg-[radial-gradient(1200px_700px_at_0%_-10%,rgba(16,185,129,0.18),transparent_55%),radial-gradient(900px_600px_at_100%_0%,rgba(20,184,166,0.14),transparent_45%),linear-gradient(180deg,#f6faf7_0%,#f5f7f3_45%,#f3f6f2_100%)] dark:bg-[radial-gradient(1200px_700px_at_0%_-10%,rgba(16,185,129,0.16),transparent_55%),radial-gradient(900px_600px_at_100%_0%,rgba(20,184,166,0.12),transparent_45%),linear-gradient(180deg,#07110d_0%,#070d0a_45%,#060b09_100%)]" />
                <div className="absolute inset-0 opacity-[0.32] [background-image:linear-gradient(to_right,rgba(16,185,129,0.12)_1px,transparent_1px),linear-gradient(to_bottom,rgba(16,185,129,0.12)_1px,transparent_1px)] [background-size:64px_64px] [mask-image:radial-gradient(ellipse_70%_55%_at_15%_0%,#000_35%,transparent_100%)] dark:opacity-[0.14]" />
                <div className="animate-drift absolute -left-28 top-16 h-96 w-96 rounded-full bg-emerald-400/20 blur-3xl dark:bg-emerald-500/12" />
                <div className="animate-drift-reverse absolute right-[-8rem] top-24 h-[28rem] w-[28rem] rounded-full bg-teal-300/20 blur-3xl dark:bg-teal-500/10" />
                <div className="animate-glow absolute left-[28%] top-[-4rem] h-80 w-80 rounded-full bg-lime-300/20 blur-3xl dark:bg-lime-400/10" />
                <div className="animate-float-slow absolute right-[18%] top-40 h-40 w-40 rounded-full border border-white/40 bg-white/20 backdrop-blur-3xl dark:border-white/10 dark:bg-white/5" />
            </div>

            <main className="relative w-full px-4 pb-20 pt-28 sm:px-6 lg:px-8 sm:pt-32">
                <section className="liquid-glass-panel glass-hover relative overflow-hidden rounded-[2rem] p-6 sm:p-8 lg:p-10">
                    <span aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-px bg-white/90 dark:bg-white/20" />
                    <span aria-hidden className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-emerald-400/20 blur-3xl dark:bg-emerald-500/15" />
                    <span aria-hidden className="pointer-events-none absolute -bottom-28 left-10 h-64 w-64 rounded-full bg-cyan-300/20 blur-3xl dark:bg-cyan-500/10" />
                    <span aria-hidden className="pointer-events-none absolute left-1/2 top-0 h-40 w-[70%] -translate-x-1/2 rounded-full bg-white/30 blur-3xl dark:bg-white/5" />

                    <div className="relative grid gap-8 xl:grid-cols-[minmax(0,1fr)_auto] xl:items-end">
                        <div className="max-w-3xl">
                            <span className="liquid-pill inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.18em] text-emerald-700 dark:text-emerald-300">
                                <span className="relative flex h-1.5 w-1.5">
                                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-500 opacity-75" />
                                    <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-emerald-500" />
                                </span>
                                Application ledger
                            </span>

                            <h1 className="mt-6 max-w-4xl text-balance text-3xl font-bold leading-[1.05] tracking-tight text-stone-900 sm:text-4xl md:text-5xl xl:text-6xl dark:text-white">
                                Your bids,{" "}
                                <span className="bg-gradient-to-r from-emerald-600 via-emerald-500 to-lime-500 bg-clip-text text-transparent dark:from-emerald-300 dark:via-emerald-400 dark:to-lime-300">
                                    clearly tracked.
                                </span>
                            </h1>
                            <p className="mt-4 max-w-2xl text-pretty text-sm leading-relaxed text-stone-600 sm:text-base dark:text-stone-300">
                                Monitor every submitted proposal, compare bid value against tender budgets, and follow review status from a single liquid-glass workspace.
                            </p>

                            <div className="mt-5 flex flex-wrap gap-2">
                                <span className="liquid-pill rounded-full px-3 py-1.5 text-[11px] font-medium text-stone-600 dark:text-stone-300">
                                    Applicant #{data.length > 0 ? data[0].user_id : "—"}
                                </span>
                                <span className="liquid-pill rounded-full px-3 py-1.5 text-[11px] font-medium text-stone-600 dark:text-stone-300">
                                    {categories} categor{categories === 1 ? "y" : "ies"}
                                </span>
                                <span className="liquid-pill rounded-full px-3 py-1.5 text-[11px] font-medium text-stone-600 dark:text-stone-300">
                                    {pending} awaiting review
                                </span>
                            </div>
                        </div>

                        <div className="grid grid-cols-2 gap-3 sm:grid-cols-2 xl:w-[22rem]">
                            <div className="liquid-pill rounded-[1.5rem] px-4 py-4">
                                <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-stone-400 dark:text-stone-500">Applications</p>
                                <p className="mt-2 text-2xl font-bold tracking-tight text-stone-900 dark:text-white">{data.length}</p>
                                <p className="mt-1 text-[11px] text-stone-500 dark:text-stone-400">On record</p>
                              
                            </div>
                            <div className="liquid-pill rounded-[1.5rem] px-4 py-4">
                                <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-stone-400 dark:text-stone-500">Bid value</p>
                                <p className="mt-2 text-2xl font-bold tracking-tight text-stone-900 dark:text-white">{money(totalBid)}</p>
                                <p className="mt-1 text-[11px] text-stone-500 dark:text-stone-400">Total submitted</p>
                            </div>
                        </div>
                    </div>
                </section>

                <section className="mt-4 grid grid-cols-2 gap-3 xl:grid-cols-4" aria-label="Application key metrics">
                    {[
                        { label: "Submitted", value: String(data.length), hint: "Total applications" },
                        { label: "Total bid value", value: money(totalBid), hint: "Across all tenders" },
                        { label: "Average bid", value: money(avgBid), hint: "Per application" },
                        { label: "Proposals linked", value: String(proposals), hint: "Files available to view" },
                    ].map((stat) => (
                        <div key={stat.label} className="liquid-glass-panel glass-hover relative overflow-hidden rounded-[1.75rem] p-4 sm:p-5">
                            <span aria-hidden className="pointer-events-none absolute inset-x-4 top-0 h-px bg-gradient-to-r from-transparent via-white/90 to-transparent dark:via-white/25" />
                            <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-stone-400 dark:text-stone-500">{stat.label}</p>
                            <p className="mt-2 truncate text-xl font-bold tracking-tight text-stone-900 sm:text-2xl dark:text-white">{stat.value}</p>
                            <p className="mt-1 text-[11px] text-stone-500 dark:text-stone-400">{stat.hint}</p>
                        </div>
                    ))}
                </section>

                <section className="mt-8">
                    <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
                        <div>
                            <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-emerald-700/80 dark:text-emerald-300/80">Application ledger</p>
                            <h2 className="mt-1 text-xl font-bold tracking-tight text-stone-900 sm:text-2xl dark:text-white">Submitted applications</h2>
                            <p className="mt-1 text-sm text-stone-500 dark:text-stone-400">Review bid details, deadlines, and proposal files.</p>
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
                                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4" aria-hidden>
                                        <circle cx="11" cy="11" r="7" />
                                        <path d="m21 21-4.3-4.3" />
                                    </svg>
                                </span>
                                <input
                                    type="text"
                                    placeholder="Search applications..."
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
                                    value={status}
                                    onChange={e => setStatus(e.target.value)}
                                    className="w-full appearance-none rounded-xl border border-white/60 bg-white/50 py-2.5 pl-10 pr-10 text-sm text-stone-700 shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_10px_24px_-16px_rgba(6,78,59,0.4)] outline-none backdrop-blur-xl transition focus:border-emerald-500/70 focus:bg-white/70 focus:shadow-[0_0_0_2px_rgba(16,185,129,0.22)] dark:border-white/10 dark:bg-white/5 dark:text-white dark:focus:border-emerald-400/60 dark:focus:bg-white/10 dark:focus:shadow-[0_0_0_2px_rgba(52,211,153,0.18)]"
                                >
                                    <option value="" className="bg-white text-stone-900 dark:bg-[#101a16] dark:text-white">All statuses</option>
                                    <option value="Pending" className="bg-white text-stone-900 dark:bg-[#101a16] dark:text-white">Pending</option>
                                    <option value="Approved" className="bg-white text-stone-900 dark:bg-[#101a16] dark:text-white">Approved</option>
                                </select>
                                <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-stone-400 dark:text-stone-500">
                                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4" aria-hidden>
                                        <path d="m6 9 6 6 6-6" />
                                    </svg>
                                </span>
                            </label>
                            {(search || status) && (
                                <button
                                    type="button"
                                    onClick={() => { setSearch(""); setStatus("") }}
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
                                {data.length} on record
                            </span>
                        </div>
                    </div>

                    {data.length > 0 && (
                        <div className="mt-5 liquid-glass-panel glass-hover overflow-hidden rounded-[1.75rem]">
                            <div className="overflow-x-auto">
                                <table className="min-w-full text-left text-sm">
                                    <thead className="border-b border-white/60 bg-white/35 text-[11px] font-semibold uppercase tracking-[0.14em] text-stone-500 dark:border-white/10 dark:bg-white/5 dark:text-stone-400">
                                        <tr>
                                            <th className="px-4 py-4 sm:px-6">Tender</th>
                                            <th className="px-4 py-4">Company</th>
                                            <th className="px-4 py-4">Category</th>
                                            <th className="px-4 py-4">Bid</th>
                                            <th className="px-4 py-4">Budget</th>
                                            <th className="px-4 py-4">Utilisation</th>
                                            <th className="px-4 py-4">Status</th>
                                            <th className="px-4 py-4">Applied</th>
                                            <th className="px-4 py-4">Deadline</th>
                                            <th className="px-4 py-4 sm:px-6">Proposal</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-white/50 dark:divide-white/10">
                                        {data.map((item, index) => {
                                            const percentage = Number(item.budget || 0) > 0 ? Math.min(100, Math.max(0, (Number(item.bid_amount || 0) / Number(item.budget)) * 100)) : 0
                                            return (
                                                <tr key={`${item.tender_id}-${item.applied_at}-${index}`} className="align-top transition-colors hover:bg-white/35 dark:hover:bg-white/5">
                                                    <td className="px-4 py-4 sm:px-6">
                                                        <p className="font-semibold text-stone-900 dark:text-white">#{item.tender_id} {item.title}</p>
                                                        <p className="mt-1 max-w-xs text-xs leading-relaxed text-stone-500 dark:text-stone-400">{item.description || "No description provided."}</p>
                                                    </td>
                                                    <td className="px-4 py-4 text-stone-700 dark:text-stone-200">{item.company_name}</td>
                                                    <td className="px-4 py-4">
                                                        <span className="liquid-pill inline-flex rounded-full px-2.5 py-1 text-[10px] font-semibold text-stone-600 dark:text-stone-300">{item.category || "Uncategorised"}</span>
                                                    </td>
                                                    <td className="px-4 py-4 font-semibold text-stone-900 dark:text-white">{money(item.bid_amount)}</td>
                                                    <td className="px-4 py-4 text-stone-700 dark:text-stone-200">{money(item.budget)}</td>
                                                    <td className="px-4 py-4">
                                                        <div className="min-w-[9rem]">
                                                            <div className="mb-1.5 flex items-center justify-between text-[11px] text-stone-500 dark:text-stone-400">
                                                                <span>Share</span>
                                                                <span className="font-semibold text-stone-700 dark:text-stone-200">{percentage.toFixed(1)}%</span>
                                                            </div>
                                                            <div className="h-2 overflow-hidden rounded-full bg-stone-200/70 dark:bg-white/10">
                                                                <div className={`h-full rounded-full ${bidTone(percentage)}`} style={{ width: `${percentage}%` }} />
                                                            </div>
                                                        </div>
                                                    </td>
                                                    <td className="px-4 py-4">
                                                        <span className={`inline-flex rounded-full px-2.5 py-1 text-[10px] font-bold ring-1 ${statusStyle(item.status)}`}>{item.status || "Unknown"}</span>
                                                    </td>
                                                    <td className="px-4 py-4 text-stone-600 dark:text-stone-300">{displayDate(item.applied_at)}</td>
                                                    <td className="px-4 py-4 text-stone-600 dark:text-stone-300">{displayDate(item.deadline)}</td>
                                                    <td className="px-4 py-4 sm:px-6">
                                                        <a href={item.proposal_file} target="_blank" rel="noopener noreferrer" className="liquid-button inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-[11px] font-semibold text-white">
                                                            View
                                                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-3.5 w-3.5"><path d="M14 3h7v7M10 14 21 3" /><path d="M21 14v5a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5" /></svg>
                                                        </a>
                                                    </td>
                                                </tr>
                                            )
                                        })}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    )}

                    {data.length === 0 && (
                        <div className="liquid-glass-panel glass-hover mt-5 flex flex-col items-start rounded-[1.75rem] px-6 py-12 sm:px-8">
                            <span className="flex h-14 w-14 items-center justify-center rounded-2xl border border-white/60 bg-white/50 text-emerald-600 shadow-[inset_0_1px_0_rgba(255,255,255,0.9)] dark:border-white/10 dark:bg-white/5 dark:text-emerald-300">
                                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className="h-7 w-7">
                                    <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8Z" />
                                    <path d="M14 3v5h5" />
                                    <path d="M9 13h6M9 17h4" />
                                </svg>
                            </span>
                            <p className="mt-4 text-lg font-semibold text-stone-800 dark:text-stone-100">
                                {search || status ? "No matching applications" : "No applications yet"}
                            </p>
                            <p className="mt-1 max-w-xl text-sm leading-relaxed text-stone-500 dark:text-stone-400">
                                {search || status
                                    ? "Try a different search term or status filter."
                                    : "Applications you submit will appear here with their bid, status, deadlines, and proposal file."}
                            </p>
                            {(search || status) && (
                                <button
                                    type="button"
                                    onClick={() => { setSearch(""); setStatus("") }}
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
                        {data.length} application{data.length === 1 ? "" : "s"} · {money(totalBid)} in bids
                    </p>
                </footer>
            </main>
        </div>
        </>
    )
}
