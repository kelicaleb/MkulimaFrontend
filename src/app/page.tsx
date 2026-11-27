"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import Navbar from "@/components/Navbar"
import axios from "axios"
import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react"

const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL

const PALETTE = [
  "#10b981",
  "#06b6d4",
  "#6366f1",
  "#f59e0b",
  "#ec4899",
  "#84cc16",
  "#14b8a6",
  "#8b5cf6",
]

const numberFormatter = new Intl.NumberFormat("en-KE", { maximumFractionDigits: 0 })
const dateFormatter = new Intl.DateTimeFormat("en-KE", { day: "2-digit", month: "short", year: "numeric" })
const generatedFormatter = new Intl.DateTimeFormat("en-KE", {
  day: "2-digit",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
})

type Urgency = "overdue" | "closing_soon" | "this_month" | "later"
type InsightTone = "positive" | "warning" | "neutral"

type Applicant = {
  id: number
  first_name: string
  last_name: string
  email: string
  role: string
  create_at: string | null
}

type Application = {
  id: number
  tender_id: number
  user_id: number
  company_name: string
  bid_amount: number
  status: string
  applied_at: string | null
  title: string
  category: string
  budget: number
  deadline: string | null
  days_remaining: number | null
  urgency: Urgency
  bid_share_pct: number
  budget_gap: number
  share: number
}

type CategoryStat = {
  category: string
  count: number
  total: number
  average: number
  share: number
}

type StatusStat = {
  status: string
  count: number
  total: number
  share: number
}

type BudgetRangeStat = {
  key: string
  label: string
  count: number
  total: number
  share: number
}

type DeadlineBucket = {
  key: Urgency
  label: string
  count: number
  total: number
}

type Insight = {
  tone: InsightTone
  title: string
  detail: string
}

type Summary = {
  total_applications: number
  total_bid: number
  average_bid: number
  highest_bid: number
  categories: number
  companies: number
  pending: number
  closing_soon: number
  overdue: number
  over_budget: number
  average_bid_share: number
  next_deadline: string | null
  next_deadline_title: string | null
  next_deadline_days: number | null
}

type Report = {
  user: Applicant
  generated_at: string
  summary: Summary
  by_category: CategoryStat[]
  by_status: StatusStat[]
  by_budget_range: BudgetRangeStat[]
  deadline_buckets: DeadlineBucket[]
  applications: Application[]
  insights: Insight[]
}

const URGENCY_STYLES: Record<Urgency, string> = {
  overdue: "bg-rose-500/10 text-rose-700 ring-rose-500/20 dark:bg-rose-400/10 dark:text-rose-300 dark:ring-rose-400/20",
  closing_soon: "bg-amber-500/10 text-amber-700 ring-amber-500/20 dark:bg-amber-400/10 dark:text-amber-300 dark:ring-amber-400/20",
  this_month: "bg-cyan-500/10 text-cyan-700 ring-cyan-500/20 dark:bg-cyan-400/10 dark:text-cyan-300 dark:ring-cyan-400/20",
  later: "bg-emerald-500/10 text-emerald-700 ring-emerald-500/20 dark:bg-emerald-400/10 dark:text-emerald-300 dark:ring-emerald-400/20",
}

const DEADLINE_COLORS: Record<Urgency, string> = {
  overdue: "bg-rose-500",
  closing_soon: "bg-amber-500",
  this_month: "bg-cyan-500",
  later: "bg-emerald-500",
}

const TONE_STYLES: Record<InsightTone, string> = {
  positive:
    "border-emerald-500/20 bg-emerald-500/10 text-emerald-700 dark:border-emerald-400/20 dark:bg-emerald-400/10 dark:text-emerald-200",
  warning:
    "border-amber-500/20 bg-amber-500/10 text-amber-700 dark:border-amber-400/20 dark:bg-amber-400/10 dark:text-amber-200",
  neutral:
    "border-cyan-500/20 bg-cyan-500/10 text-cyan-700 dark:border-cyan-400/20 dark:bg-cyan-400/10 dark:text-cyan-200",
}

const money = (value: number) => `KSh ${numberFormatter.format(Math.round(value || 0))}`

const compactMoney = (value: number) => {
  const amount = value || 0
  if (amount >= 1_000_000_000) return `KSh ${(amount / 1_000_000_000).toFixed(1)}B`
  if (amount >= 1_000_000) return `KSh ${(amount / 1_000_000).toFixed(1)}M`
  if (amount >= 1_000) return `KSh ${Math.round(amount / 1_000)}K`
  return money(amount)
}

const formatDate = (value: string | null) => {
  if (!value) return "No date"
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return "No date"
  return dateFormatter.format(date)
}

const formatGenerated = (value: string) => {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return "just now"
  return generatedFormatter.format(date)
}

const initials = (first: string, last: string) =>
  `${first.charAt(0)}${last.charAt(0)}`.toUpperCase() || "MU"

const deadlineLabel = (application: { days_remaining: number | null }) => {
  if (application.days_remaining === null) return "No date"
  if (application.days_remaining < 0) return `${Math.abs(application.days_remaining)}d overdue`
  if (application.days_remaining === 0) return "Closes today"
  return `${application.days_remaining}d left`
}

const bidTone = (percentage: number) => {
  if (percentage > 100) {
    return {
      bar: "bg-gradient-to-r from-rose-500 to-red-400",
      text: "text-rose-700 dark:text-rose-300",
      label: "Above budget",
    }
  }
  if (percentage >= 80) {
    return {
      bar: "bg-gradient-to-r from-amber-500 to-orange-400",
      text: "text-amber-700 dark:text-amber-300",
      label: "Near ceiling",
    }
  }
  if (percentage >= 50) {
    return {
      bar: "bg-gradient-to-r from-cyan-500 to-teal-400",
      text: "text-cyan-700 dark:text-cyan-300",
      label: "Balanced",
    }
  }
  return {
    bar: "bg-gradient-to-r from-emerald-500 to-lime-400",
    text: "text-emerald-700 dark:text-emerald-300",
    label: "Conservative",
  }
}

function Panel({ children, className = "", id }: { children: ReactNode; className?: string; id?: string }) {
  return (
    <section
      id={id}
      className={`liquid-glass-panel glass-hover relative overflow-hidden rounded-[28px] border border-white/60 shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_18px_50px_-24px_rgba(6,78,59,0.45)] dark:border-white/10 dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.12),0_20px_50px_-24px_rgba(0,0,0,0.9)] ${className}`}
    >
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-white/50 to-transparent dark:from-white/5"
      />
      <div className="relative">{children}</div>
    </section>
  )
}

function SectionHeading({
  eyebrow,
  title,
  description,
  action,
}: {
  eyebrow: string
  title: string
  description?: string
  action?: ReactNode
}) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
      <div>
        <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-emerald-700/80 dark:text-emerald-300/80">
          {eyebrow}
        </p>
        <h2 className="mt-1.5 text-lg font-bold tracking-tight text-stone-900 dark:text-white">{title}</h2>
        {description ? (
          <p className="mt-1 max-w-xl text-xs leading-relaxed text-stone-500 dark:text-stone-400">
            {description}
          </p>
        ) : null}
      </div>
      {action}
    </div>
  )
}

function StatCard({
  label,
  value,
  detail,
  icon,
  accent,
}: {
  label: string
  value: string
  detail: string
  icon: ReactNode
  accent: string
}) {
  return (
    <Panel className="p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-stone-500 dark:text-stone-400">
            {label}
          </p>
          <p className="mt-2 truncate text-2xl font-bold tracking-tight text-stone-900 dark:text-white">
            {value}
          </p>
          <p className="mt-1.5 truncate text-xs text-stone-500 dark:text-stone-400">{detail}</p>
        </div>
        <span
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl ring-1 ${accent}`}
        >
          {icon}
        </span>
      </div>
    </Panel>
  )
}

function DonutChart({ data, total }: { data: CategoryStat[]; total: number }) {
  const radius = 42
  const circumference = 2 * Math.PI * radius

  const segments = data.map((item, index) => {
    const length = total > 0 ? (item.total / total) * circumference : 0
    const offset = data.slice(0, index).reduce((sum, previous) => {
      const previousLength = total > 0 ? (previous.total / total) * circumference : 0
      return sum + previousLength
    }, 0)
    return {
      ...item,
      color: PALETTE[index % PALETTE.length],
      dash: `${length} ${circumference - length}`,
      offset,
    }
  })

  return (
    <div className="mt-6 grid gap-6 sm:grid-cols-[190px_1fr] sm:items-center">
      <div className="relative h-44 w-44" role="img" aria-label="Bid value by category">
        <svg viewBox="0 0 112 112" className="h-full w-full">
          <circle
            cx="56"
            cy="56"
            r={radius}
            fill="none"
            stroke="currentColor"
            strokeWidth="12"
            className="text-stone-200/70 dark:text-white/10"
          />
          {segments.map((segment) => (
            <circle
              key={segment.category}
              cx="56"
              cy="56"
              r={radius}
              fill="none"
              stroke={segment.color}
              strokeWidth="12"
              strokeLinecap="round"
              strokeDasharray={segment.dash}
              strokeDashoffset={-segment.offset}
              transform="rotate(-90 56 56)"
              className="drop-shadow-[0_2px_5px_rgba(16,185,129,0.25)]"
            >
              <title>{`${segment.category}: ${money(segment.total)} (${segment.share}%)`}</title>
            </circle>
          ))}
        </svg>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-stone-400 dark:text-stone-500">
            Total bids
          </span>
          <span className="mt-1 text-lg font-bold tracking-tight text-stone-900 dark:text-white">
            {compactMoney(total)}
          </span>
        </div>
      </div>

      {data.length === 0 ? (
        <EmptyState
          compact
          title="No category data"
          detail="Submit an application to see where your bidding budget is concentrated."
        />
      ) : (
        <div className="max-h-56 space-y-2.5 overflow-y-auto pr-1 scrollbar-none">
          {data.map((item, index) => (
            <div
              key={item.category}
              className="flex items-center gap-3 rounded-2xl border border-white/50 bg-white/35 px-3 py-2 dark:border-white/10 dark:bg-white/5"
            >
              <span
                className="h-2.5 w-2.5 shrink-0 rounded-full shadow-[0_0_0_4px_rgba(16,185,129,0.08)]"
                style={{ backgroundColor: PALETTE[index % PALETTE.length] }}
              />
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-semibold text-stone-800 dark:text-stone-100">
                  {item.category}
                </p>
                <p className="text-[11px] text-stone-500 dark:text-stone-400">{item.count} application{item.count === 1 ? "" : "s"}</p>
              </div>
              <div className="text-right">
                <p className="text-xs font-bold text-stone-900 dark:text-white">{item.share}%</p>
                <p className="text-[11px] text-stone-500 dark:text-stone-400">{compactMoney(item.total)}</p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

function BidIntensityChart({ applications }: { applications: Application[] }) {
  const top = applications.slice(0, 5)

  if (top.length === 0) {
    return (
      <EmptyState
        title="No bids to compare yet"
        detail="Your highest bid-to-budget ratios will appear here once you apply."
      />
    )
  }

  return (
    <div className="mt-6 space-y-4">
      {top.map((application) => {
        const tone = bidTone(application.bid_share_pct)
        const width = Math.min(100, Math.max(0, application.bid_share_pct))
        return (
          <div key={application.id}>
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="truncate text-xs font-semibold text-stone-800 dark:text-stone-100">
                  {application.title}
                </p>
                <p className="mt-0.5 text-[11px] text-stone-500 dark:text-stone-400">
                  {money(application.bid_amount)} of {money(application.budget)}
                </p>
              </div>
              <div className="shrink-0 text-right">
                <p className={`text-xs font-bold ${tone.text}`}>{application.bid_share_pct}%</p>
                <p className="text-[10px] uppercase tracking-wider text-stone-400 dark:text-stone-500">
                  {tone.label}
                </p>
              </div>
            </div>
            <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-stone-200/70 dark:bg-white/10">
              <div
                className={`h-full rounded-full transition-all duration-500 ${tone.bar}`}
                style={{ width: `${width}%` }}
              />
            </div>
          </div>
        )
      })}
    </div>
  )
}

function DeadlineExposure({
  buckets,
  summary,
}: {
  buckets: DeadlineBucket[]
  summary: Summary
}) {
  const total = buckets.reduce((sum, bucket) => sum + bucket.count, 0)

  return (
    <div className="mt-6">
      <div className="flex h-3.5 overflow-hidden rounded-full bg-stone-200/70 shadow-inner dark:bg-white/10">
        {total > 0 ? (
          buckets.map((bucket) => (
            <div
              key={bucket.key}
              className={`${DEADLINE_COLORS[bucket.key]} h-full transition-all duration-500`}
              style={{ width: `${(bucket.count / total) * 100}%` }}
              title={`${bucket.label}: ${bucket.count}`}
            />
          ))
        ) : (
          <div className="h-full w-full bg-stone-300/70 dark:bg-white/10" />
        )}
      </div>

      <div className="mt-5 grid grid-cols-2 gap-2.5">
        {buckets.map((bucket) => (
          <div
            key={bucket.key}
            className="rounded-2xl border border-white/50 bg-white/35 px-3 py-2.5 dark:border-white/10 dark:bg-white/5"
          >
            <div className="flex items-center gap-2">
              <span className={`h-2 w-2 rounded-full ${DEADLINE_COLORS[bucket.key]}`} />
              <p className="truncate text-[11px] font-medium text-stone-600 dark:text-stone-300">
                {bucket.label}
              </p>
            </div>
            <p className="mt-1.5 text-lg font-bold tracking-tight text-stone-900 dark:text-white">
              {bucket.count}
            </p>
          </div>
        ))}
      </div>

      <div className="mt-4 rounded-2xl border border-emerald-500/15 bg-emerald-500/5 px-3.5 py-3 dark:border-emerald-400/15 dark:bg-emerald-400/5">
        <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-emerald-700/80 dark:text-emerald-300/80">
          Next deadline
        </p>
        <p className="mt-1 truncate text-xs font-semibold text-stone-800 dark:text-stone-100">
          {summary.next_deadline_title || "No upcoming deadline"}
        </p>
        <p className="mt-0.5 text-[11px] text-stone-500 dark:text-stone-400">
          {summary.next_deadline_days === null
            ? "Add an application with a live deadline"
            : `${formatDate(summary.next_deadline)} · ${deadlineLabel({
                days_remaining: summary.next_deadline_days,
              })}`}
        </p>
      </div>
    </div>
  )
}

function BidDistribution({ rows }: { rows: BudgetRangeStat[] }) {
  const maxShare = Math.max(...rows.map((row) => row.share), 1)

  if (rows.length === 0) {
    return (
      <EmptyState
        title="No bid distribution yet"
        detail="Bid bands will chart your application value spread as soon as you apply."
      />
    )
  }

  return (
    <div className="mt-6 space-y-3">
      {rows.map((row, index) => (
        <div key={row.key}>
          <div className="flex items-center justify-between gap-3">
            <p className="text-xs font-semibold text-stone-700 dark:text-stone-200">{row.label}</p>
            <div className="flex items-center gap-3">
              <p className="text-xs font-bold text-stone-900 dark:text-white">{row.count}</p>
              <p className="w-20 text-right text-[11px] text-stone-500 dark:text-stone-400">
                {compactMoney(row.total)}
              </p>
            </div>
          </div>
          <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-stone-200/70 dark:bg-white/10">
            <div
              className="h-full rounded-full transition-all duration-500"
              style={{
                width: `${Math.max(4, (row.share / maxShare) * 100)}%`,
                backgroundColor: PALETTE[index % PALETTE.length],
              }}
            />
          </div>
        </div>
      ))}
    </div>
  )
}

function StatusMixChart({ rows }: { rows: StatusStat[] }) {
  if (rows.length === 0) return <EmptyState compact title="No status data" detail="Application statuses will chart here once available." />
  const max = Math.max(...rows.map((r) => r.count), 1)
  return (
    <div className="mt-6 space-y-3">
      {rows.map((row, index) => (
        <div key={row.status}>
          <div className="flex items-center justify-between gap-3 text-xs">
            <span className="font-semibold text-stone-700 dark:text-stone-200">{row.status}</span>
            <span className="font-bold text-stone-900 dark:text-white">{row.count}</span>
          </div>
          <div className="mt-1.5 h-2.5 overflow-hidden rounded-full bg-stone-200/70 dark:bg-white/10">
            <div className="h-full rounded-full" style={{ width: `${Math.max(6, (row.count / max) * 100)}%`, backgroundColor: PALETTE[index % PALETTE.length] }} />
          </div>
        </div>
      ))}
    </div>
  )
}

function BidBudgetChart({ applications }: { applications: Application[] }) {
  const top = applications.slice(0, 6)
  if (top.length === 0) return <EmptyState compact title="No bid comparison" detail="Bid vs budget bars appear after applications are submitted." />
  const max = Math.max(...top.map((a) => Math.max(a.bid_amount, a.budget)), 1)
  return (
    <div className="mt-6 space-y-4">
      {top.map((a) => (
        <div key={a.id} className="rounded-2xl border border-white/50 bg-white/35 p-3 dark:border-white/10 dark:bg-white/5">
          <p className="truncate text-xs font-semibold text-stone-800 dark:text-stone-100">{a.title}</p>
          <div className="mt-2 space-y-1.5">
            <div className="flex items-center gap-2">
              <span className="w-12 text-[10px] font-semibold uppercase tracking-wider text-stone-400">Bid</span>
              <div className="h-2 flex-1 overflow-hidden rounded-full bg-stone-200/70 dark:bg-white/10"><div className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-lime-400" style={{ width: `${(a.bid_amount / max) * 100}%` }} /></div>
              <span className="w-20 text-right text-[11px] text-stone-500 dark:text-stone-400">{compactMoney(a.bid_amount)}</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-12 text-[10px] font-semibold uppercase tracking-wider text-stone-400">Budget</span>
              <div className="h-2 flex-1 overflow-hidden rounded-full bg-stone-200/70 dark:bg-white/10"><div className="h-full rounded-full bg-gradient-to-r from-cyan-500 to-teal-400" style={{ width: `${(a.budget / max) * 100}%` }} /></div>
              <span className="w-20 text-right text-[11px] text-stone-500 dark:text-stone-400">{compactMoney(a.budget)}</span>
            </div>
          </div>
        </div>
      ))}
    </div>
  )
}

function InsightsPanel({ insights }: { insights: Insight[] }) {
  if (insights.length === 0) {
    return (
      <EmptyState
        compact
        title="No insights yet"
        detail="Personal recommendations will be generated from your applications."
      />
    )
  }

  return (
    <div className="mt-6 space-y-3">
      {insights.map((insight) => (
        <div
          key={`${insight.tone}-${insight.title}`}
          className={`rounded-2xl border px-3.5 py-3 ${TONE_STYLES[insight.tone]}`}
        >
          <div className="flex items-start gap-2.5">
            <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-current" />
            <div>
              <p className="text-xs font-bold">{insight.title}</p>
              <p className="mt-1 text-[11px] leading-relaxed opacity-80">{insight.detail}</p>
            </div>
          </div>
        </div>
      ))}
    </div>
  )
}

function ApplicationsTable({ applications }: { applications: Application[] }) {
  if (applications.length === 0) {
    return (
      <EmptyState
        title="Your application ledger is empty"
        detail="Browse open tenders and submit your first bid to start building this report."
        action={
          <Link
            href="/tenders"
            className="liquid-button inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold text-white"
          >
            Browse tenders
            <ArrowRightIcon className="h-3.5 w-3.5" />
          </Link>
        }
      />
    )
  }

  return (
    <div className="mt-6 overflow-x-auto scrollbar-none">
      <table className="w-full min-w-[780px] border-separate border-spacing-0 text-left">
        <thead>
          <tr className="text-[10px] font-bold uppercase tracking-[0.14em] text-stone-400 dark:text-stone-500">
            <th className="px-3 pb-3 font-bold">Tender</th>
            <th className="px-3 pb-3 font-bold">Company</th>
            <th className="px-3 pb-3 text-right font-bold">Bid</th>
            <th className="px-3 pb-3 text-right font-bold">Budget</th>
            <th className="px-3 pb-3 font-bold">Intensity</th>
            <th className="px-3 pb-3 font-bold">Deadline</th>
            <th className="px-3 pb-3 font-bold">Status</th>
          </tr>
        </thead>
        <tbody>
          {applications.slice(0, 8).map((application) => {
            const tone = bidTone(application.bid_share_pct)
            return (
              <tr
                key={application.id}
                className="border-t border-white/50 transition-colors hover:bg-white/30 dark:border-white/10 dark:hover:bg-white/5"
              >
                <td className="max-w-[240px] px-3 py-3.5">
                  <p className="truncate text-xs font-semibold text-stone-800 dark:text-stone-100">
                    {application.title}
                  </p>
                  <p className="mt-0.5 text-[11px] text-stone-500 dark:text-stone-400">
                    #{application.tender_id} · {application.category}
                  </p>
                </td>
                <td className="px-3 py-3.5">
                  <p className="truncate text-xs text-stone-700 dark:text-stone-200">
                    {application.company_name}
                  </p>
                </td>
                <td className="px-3 py-3.5 text-right text-xs font-bold text-stone-900 dark:text-white">
                  {compactMoney(application.bid_amount)}
                </td>
                <td className="px-3 py-3.5 text-right text-xs text-stone-600 dark:text-stone-300">
                  {compactMoney(application.budget)}
                </td>
                <td className="px-3 py-3.5">
                  <div className="flex items-center gap-2">
                    <div className="h-1.5 w-16 overflow-hidden rounded-full bg-stone-200/70 dark:bg-white/10">
                      <div
                        className={`h-full rounded-full ${tone.bar}`}
                        style={{ width: `${Math.min(100, Math.max(0, application.bid_share_pct))}%` }}
                      />
                    </div>
                    <span className={`text-[11px] font-bold ${tone.text}`}>{application.bid_share_pct}%</span>
                  </div>
                </td>
                <td className="px-3 py-3.5">
                  <span
                    className={`inline-flex rounded-full px-2.5 py-1 text-[10px] font-bold ring-1 ${URGENCY_STYLES[application.urgency]}`}
                  >
                    {deadlineLabel(application)}
                  </span>
                </td>
                <td className="px-3 py-3.5">
                  <span className="liquid-pill inline-flex rounded-full px-2.5 py-1 text-[10px] font-bold text-stone-600 dark:text-stone-300">
                    {application.status}
                  </span>
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
      {applications.length > 8 ? (
        <p className="px-3 pt-3 text-[11px] text-stone-500 dark:text-stone-400">
          Showing the 8 most recent applications of {applications.length}.
        </p>
      ) : null}
    </div>
  )
}

function EmptyState({
  title,
  detail,
  action,
  compact = false,
}: {
  title: string
  detail: string
  action?: ReactNode
  compact?: boolean
}) {
  return (
    <div
      className={`flex flex-col items-center justify-center rounded-3xl border border-dashed border-stone-300/80 bg-white/25 text-center dark:border-white/15 dark:bg-white/5 ${compact ? "px-4 py-6" : "px-5 py-10"}`}
    >
      <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-emerald-500/10 text-emerald-700 ring-1 ring-emerald-500/20 dark:bg-emerald-400/10 dark:text-emerald-300 dark:ring-emerald-400/20">
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="h-5 w-5"
        >
          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z" />
          <path d="M14 2v6h6M8 13h8M8 17h5" />
        </svg>
      </span>
      <p className="mt-3 text-sm font-semibold text-stone-800 dark:text-stone-100">{title}</p>
      <p className="mt-1 max-w-sm text-xs leading-relaxed text-stone-500 dark:text-stone-400">{detail}</p>
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  )
}

function DashboardSkeleton() {
  return (
    <div className="mt-6 space-y-4" aria-label="Loading application report">
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[0, 1, 2, 3].map((item) => (
          <div key={item} className="skeleton h-28 rounded-[28px]" />
        ))}
      </div>
      <div className="grid gap-4 xl:grid-cols-12">
        <div className="skeleton h-80 rounded-[28px] xl:col-span-5" />
        <div className="skeleton h-80 rounded-[28px] xl:col-span-7" />
      </div>
      <div className="grid gap-4 xl:grid-cols-12">
        <div className="skeleton h-72 rounded-[28px] xl:col-span-5" />
        <div className="skeleton h-72 rounded-[28px] xl:col-span-7" />
      </div>
    </div>
  )
}

function ArrowRightIcon({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <path d="M5 12h14M13 6l6 6-6 6" />
    </svg>
  )
}

export default function Home() {
  const router = useRouter()
  const [report, setReport] = useState<Report | null>(null)
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async (manual = false) => {
    const userId = localStorage.getItem("user_id")
    if (!userId || userId === "null") {
      setLoading(false)
      router.push("/login")
      return
    }

    if (manual) setRefreshing(true)
    else setLoading(true)

    try {
      const roleResponse = await axios.get(`${BACKEND_URL}/users/userRole/${userId}`)
      if (roleResponse.data === "Lender") {
        router.push("/loginLender")
        return
      }
      if (roleResponse.data !== "User") {
        router.push("/login")
        return
      }

      const response = await axios.get<Report>(`${BACKEND_URL}/insights/applicant/${userId}`)
      setReport(response.data)
      setError(null)
    } catch (loadError) {
      console.error("Failed to load applicant report", loadError)
      if (axios.isAxiosError(loadError) && loadError.response?.status === 403) {
        router.push("/login")
        return
      }
      setError("We could not load your application report. Please try again.")
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }, [router])

  useEffect(() => {
    const timer = window.setTimeout(() => void load(), 0)
    return () => window.clearTimeout(timer)
  }, [load])

  const firstName = report?.user.first_name || "Applicant"
  const fullName = report ? `${report.user.first_name} ${report.user.last_name}`.trim() : "Tender applicant"
  const avatar = report
    ? initials(report.user.first_name, report.user.last_name)
    : "MU"
  const summary = report?.summary

  const nextDeadlineText = useMemo(() => {
    if (!summary) return "Loading your deadline watch"
    if (summary.next_deadline_days === null) return "No upcoming deadlines"
    return `${summary.next_deadline_title || "Next application"} · ${deadlineLabel({
      days_remaining: summary.next_deadline_days,
    })}`
  }, [summary])

  return (
    <div className="relative flex min-h-screen flex-col overflow-hidden">
      <div aria-hidden className="pointer-events-none fixed inset-0 -z-10">
        <div className="absolute inset-0 bg-gradient-to-b from-emerald-50/85 via-[#f5f7f3] to-[#f5f7f3] dark:from-emerald-950/40 dark:via-[#070d0a] dark:to-[#070d0a]" />
        <div
          className="absolute inset-0 opacity-[0.35] dark:opacity-[0.18]"
          style={{
            backgroundImage:
              "linear-gradient(to right, rgba(16,185,129,0.14) 1px, transparent 1px), linear-gradient(to bottom, rgba(16,185,129,0.14) 1px, transparent 1px)",
            backgroundSize: "56px 56px",
            maskImage: "radial-gradient(ellipse 80% 60% at 50% 0%, #000 40%, transparent 100%)",
            WebkitMaskImage: "radial-gradient(ellipse 80% 60% at 50% 0%, #000 40%, transparent 100%)",
          }}
        />
        <div className="animate-drift absolute -left-24 top-10 h-80 w-80 rounded-full bg-emerald-400/25 blur-3xl dark:bg-emerald-500/15" />
        <div className="animate-drift-reverse absolute -right-20 top-32 h-96 w-96 rounded-full bg-lime-300/25 blur-3xl dark:bg-lime-400/10" />
        <div className="animate-glow absolute left-1/2 top-0 h-72 w-72 -translate-x-1/2 rounded-full bg-teal-300/25 blur-3xl dark:bg-teal-500/10" />
      </div>

      <Navbar />

      <main className="w-full flex-1 px-4 pb-20 pt-28 sm:px-6 lg:px-8 sm:pt-36">
        <Panel className="p-5 sm:p-7">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex min-w-0 items-start gap-4">
              <div className="relative flex h-14 w-14 shrink-0 items-center justify-center rounded-[20px] bg-gradient-to-br from-emerald-400 via-emerald-500 to-teal-500 text-base font-bold text-white shadow-[0_12px_28px_-10px_rgba(5,150,105,0.9)] ring-1 ring-white/60 dark:ring-white/15">
                {avatar}
                <span className="absolute -bottom-1 -right-1 h-3.5 w-3.5 rounded-full border-2 border-white bg-lime-400 dark:border-stone-900" />
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="liquid-pill inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-emerald-700 dark:text-emerald-300">
                    <span className="relative flex h-1.5 w-1.5">
                      <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-500 opacity-75" />
                      <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-emerald-500" />
                    </span>
                    Applicant workspace
                  </span>
                  <span className="liquid-pill rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-stone-500 dark:text-stone-400">
                    users.role = User
                  </span>
                </div>
                <h1 className="mt-3 text-balance text-2xl font-bold tracking-tight text-stone-900 sm:text-3xl dark:text-white">
                  Welcome back, <span className="bg-gradient-to-r from-emerald-600 via-emerald-500 to-lime-500 bg-clip-text text-transparent dark:from-emerald-300 dark:via-emerald-400 dark:to-lime-300">{firstName}.</span>
                </h1>
                <p className="mt-1.5 text-sm text-stone-500 dark:text-stone-400">
                  {fullName} · Your tender applications, bid exposure and deadline intelligence in one view.
                </p>
                <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11px] text-stone-500 dark:text-stone-400">
                  <span>Report generated {report ? formatGenerated(report.generated_at) : "..."}</span>
                  <span className="hidden h-1 w-1 rounded-full bg-stone-300 sm:block dark:bg-white/20" />
                  <span className="truncate">{nextDeadlineText}</span>
                </div>
              </div>
            </div>

            <div className="flex shrink-0 flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => void load(true)}
                disabled={refreshing || loading}
                className="liquid-pill inline-flex items-center gap-2 rounded-full px-4 py-2.5 text-xs font-semibold text-stone-700 transition-colors hover:text-emerald-800 disabled:cursor-not-allowed disabled:opacity-60 dark:text-stone-200 dark:hover:text-emerald-200"
              >
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`}
                >
                  <path d="M20 11a8 8 0 1 0-2.3 5.7L20 14" />
                  <path d="M20 5v6h-6" />
                </svg>
                {refreshing ? "Refreshing" : "Refresh report"}
              </button>
              <Link
                href="/tenders"
                className="liquid-button inline-flex items-center gap-1.5 rounded-full px-4 py-2.5 text-xs font-semibold text-white"
              >
                Find tenders
                <ArrowRightIcon className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>

          {summary ? (
            <div className="mt-6 flex flex-wrap gap-2 border-t border-white/60 pt-5 dark:border-white/10">
              <span className="liquid-pill rounded-full px-3 py-1.5 text-[11px] font-medium text-stone-600 dark:text-stone-300">
                {summary.total_applications} application{summary.total_applications === 1 ? "" : "s"}
              </span>
              <span className="liquid-pill rounded-full px-3 py-1.5 text-[11px] font-medium text-stone-600 dark:text-stone-300">
                {summary.categories} categor{summary.categories === 1 ? "y" : "ies"}
              </span>
              <span className="liquid-pill rounded-full px-3 py-1.5 text-[11px] font-medium text-stone-600 dark:text-stone-300">
                {summary.pending} pending
              </span>
              <span className="liquid-pill rounded-full px-3 py-1.5 text-[11px] font-medium text-stone-600 dark:text-stone-300">
                {summary.overdue} overdue
              </span>
            </div>
          ) : null}
        </Panel>

        {error ? (
          <div
            role="alert"
            className="liquid-glass-panel mt-4 flex flex-col gap-3 rounded-3xl border border-rose-500/20 px-5 py-4 sm:flex-row sm:items-center sm:justify-between"
          >
            <div>
              <p className="text-sm font-semibold text-rose-700 dark:text-rose-300">Report unavailable</p>
              <p className="mt-0.5 text-xs text-stone-500 dark:text-stone-400">{error}</p>
            </div>
            <button
              type="button"
              onClick={() => void load(true)}
              className="liquid-button self-start rounded-full px-4 py-2 text-xs font-semibold text-white sm:self-auto"
            >
              Retry
            </button>
          </div>
        ) : null}

        {loading && !report ? (
          <DashboardSkeleton />
        ) : report && summary ? (
          <>
            <section className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4" aria-label="Application key metrics">
              <StatCard
                label="Applications submitted"
                value={String(summary.total_applications)}
                detail={`${summary.companies} compan${summary.companies === 1 ? "y" : "ies"} represented`}
                accent="bg-emerald-500/10 text-emerald-700 ring-emerald-500/20 dark:bg-emerald-400/10 dark:text-emerald-300 dark:ring-emerald-400/20"
                icon={
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5">
                    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z" />
                    <path d="M14 2v6h6M8 13h8M8 17h5" />
                  </svg>
                }
              />
              <StatCard
                label="Total bid value"
                value={compactMoney(summary.total_bid)}
                detail={`Highest bid ${compactMoney(summary.highest_bid)}`}
                accent="bg-cyan-500/10 text-cyan-700 ring-cyan-500/20 dark:bg-cyan-400/10 dark:text-cyan-300 dark:ring-cyan-400/20"
                icon={
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5">
                    <rect x="2" y="6" width="20" height="13" rx="3" />
                    <path d="M2 10h20M17 15h1" />
                  </svg>
                }
              />
              <StatCard
                label="Average bid"
                value={compactMoney(summary.average_bid)}
                detail={`${summary.average_bid_share}% of tender budgets`}
                accent="bg-indigo-500/10 text-indigo-700 ring-indigo-500/20 dark:bg-indigo-400/10 dark:text-indigo-300 dark:ring-indigo-400/20"
                icon={
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5">
                    <circle cx="12" cy="12" r="9" />
                    <path d="M12 7v5l3 2" />
                  </svg>
                }
              />
              <StatCard
                label="Deadline watch"
                value={String(summary.closing_soon + summary.overdue)}
                detail={`${summary.closing_soon} closing · ${summary.overdue} overdue`}
                accent="bg-amber-500/10 text-amber-700 ring-amber-500/20 dark:bg-amber-400/10 dark:text-amber-300 dark:ring-amber-400/20"
                icon={
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5">
                    <circle cx="12" cy="12" r="9" />
                    <path d="M12 7v5l3.5 2" />
                  </svg>
                }
              />
            </section>

            <section id="insights" className="mt-4 grid gap-4 xl:grid-cols-12">
              <Panel className="p-5 sm:p-6 xl:col-span-5">
                <SectionHeading
                  eyebrow="Portfolio mix"
                  title="Where your bids are going"
                  description="A sector-level view of application value across every tender you have applied for."
                />
                <DonutChart data={report.by_category} total={summary.total_bid} />
              </Panel>

              <Panel className="p-5 sm:p-6 xl:col-span-7">
                <SectionHeading
                  eyebrow="Pricing power"
                  title="Bid intensity against tender budget"
                  description="The ratio of each bid to the published budget reveals how aggressively you are pricing."
                  action={
                    <span className="liquid-pill self-start rounded-full px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.14em] text-stone-500 dark:text-stone-400">
                      Top 5 bids
                    </span>
                  }
                />
                <BidIntensityChart applications={report.applications} />
              </Panel>
            </section>

            <section className="mt-4 grid gap-4 xl:grid-cols-12">
              <Panel className="p-5 sm:p-6 xl:col-span-5">
                <SectionHeading
                  eyebrow="Time sensitivity"
                  title="Deadline exposure"
                  description="Every application grouped by how close its tender is to closing."
                />
                <DeadlineExposure buckets={report.deadline_buckets} summary={summary} />
              </Panel>

              <Panel className="p-5 sm:p-6 xl:col-span-7">
                <SectionHeading
                  eyebrow="Value spread"
                  title="Bid size distribution"
                  description="A quick read on whether your pipeline is built from small, mid-size or large bids."
                />
                <BidDistribution rows={report.by_budget_range} />
              </Panel>
            </section>

            <section className="mt-4 grid gap-4 xl:grid-cols-12">
              <Panel className="p-5 sm:p-6 xl:col-span-6">
                <SectionHeading eyebrow="Status mix" title="Application outcomes" description="Current review status across submitted applications." />
                <StatusMixChart rows={report.by_status} />
              </Panel>
              <Panel className="p-5 sm:p-6 xl:col-span-6">
                <SectionHeading eyebrow="Bid vs budget" title="Value comparison" description="Side-by-side bid and tender budget for recent applications." />
                <BidBudgetChart applications={report.applications} />
              </Panel>
            </section>

            <section className="mt-4 grid gap-4 xl:grid-cols-12">
              <Panel className="p-5 sm:p-6 xl:col-span-5">
                <SectionHeading
                  eyebrow="Analyst notes"
                  title="Signals from your report"
                  description="Automatically generated observations from your live tender application data."
                />
                <InsightsPanel insights={report.insights} />
              </Panel>

              <Panel id="applications" className="p-5 sm:p-6 xl:col-span-7">
                <SectionHeading
                  eyebrow="Application ledger"
                  title="Recent submissions"
                  description="Your latest bids with company, pricing, deadline and status context."
                  action={
                    <Link
                      href="/tenders"
                      className="inline-flex items-center gap-1.5 self-start text-xs font-semibold text-emerald-700 transition-colors hover:text-emerald-800 dark:text-emerald-300 dark:hover:text-emerald-200"
                    >
                      Add application
                      <ArrowRightIcon className="h-3.5 w-3.5" />
                    </Link>
                  }
                />
                <ApplicationsTable applications={report.applications} />
              </Panel>
            </section>

            {summary.total_applications === 0 ? (
              <Panel className="mt-4 p-5 sm:p-6">
                <EmptyState
                  title="Ready to build your tender pipeline?"
                  detail="Your report is connected to tender_applications. Submitting your first application will populate every chart and insight on this page."
                  action={
                    <Link
                      href="/tenders"
                      className="liquid-button inline-flex items-center gap-1.5 rounded-full px-4 py-2.5 text-xs font-semibold text-white"
                    >
                      Explore open tenders
                      <ArrowRightIcon className="h-3.5 w-3.5" />
                    </Link>
                  }
                />
              </Panel>
            ) : null}
          </>
        ) : null}
      </main>

      <footer className="border-t border-white/60 px-4 py-6 text-left text-xs text-stone-500 dark:border-white/10 dark:text-stone-500">
        © MIZANI — Personal tender intelligence for applicants.
      </footer>
    </div>
  )
}
