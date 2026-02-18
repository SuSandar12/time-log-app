import { useEffect, useMemo, useState } from 'react'
import './App.scss'
import { LOG_TYPES, type LogFormState, type LogType, type TimeLog } from './types/timeLog'
import { calculateDurationMinutes, formatMinutes } from './utils/time'

const getToday = () => new Date().toISOString().slice(0, 10)
const API_BASE = import.meta.env.VITE_API_BASE ?? 'http://localhost:4000'

interface TimeLogApi {
  id: number
  logDate: string
  timeFrom: string
  timeTo: string
  duration: number
  type: LogType
  description: string
  remark: string | null
  assignedFrom: string | null
  createdAt: string
}

const buildMonthlySummary = (logs: TimeLog[]) => {
  const summary = new Map<
    string,
    {
      totalMinutes: number
      count: number
      byType: Record<LogType, number>
    }
  >()

  logs.forEach((log) => {
    const monthKey = log.date.slice(0, 7)
    if (!summary.has(monthKey)) {
      summary.set(monthKey, {
        totalMinutes: 0,
        count: 0,
        byType: {
          Functional: 0,
          Support: 0,
          Development: 0,
        },
      })
    }

    const entry = summary.get(monthKey)!
    entry.totalMinutes += log.durationMinutes
    entry.count += 1
    entry.byType[log.type] += log.durationMinutes
  })

  return Array.from(summary.entries())
    .map(([month, data]) => ({ month, ...data }))
    .sort((a, b) => b.month.localeCompare(a.month))
}

const initialFormState: LogFormState = {
  date: getToday(),
  timeFrom: '',
  timeTo: '',
  type: 'Functional',
  description: '',
  remark: '',
  assignedFrom: '',
}

function App() {
  const [logs, setLogs] = useState<TimeLog[]>([])
  const [form, setForm] = useState<LogFormState>(initialFormState)
  const [formError, setFormError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isExporting, setIsExporting] = useState(false)
  const [exportError, setExportError] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [selectedMonth, setSelectedMonth] = useState('all')

  const durationResult = useMemo(
    () => calculateDurationMinutes(form.timeFrom, form.timeTo),
    [form.timeFrom, form.timeTo],
  )
  const durationMinutes = durationResult.minutes

  const monthlySummary = useMemo(() => buildMonthlySummary(logs), [logs])
  const totalMinutes = useMemo(
    () => logs.reduce((sum, log) => sum + log.durationMinutes, 0),
    [logs],
  )
  const monthOptions = useMemo(
    () => ['all', ...monthlySummary.map((month) => month.month)],
    [monthlySummary],
  )
  const filteredLogs = useMemo(
    () =>
      selectedMonth === 'all'
        ? logs
        : logs.filter((log) => log.date.startsWith(selectedMonth)),
    [logs, selectedMonth],
  )
  const filteredSummary = useMemo(
    () =>
      selectedMonth === 'all'
        ? monthlySummary
        : monthlySummary.filter((month) => month.month === selectedMonth),
    [monthlySummary, selectedMonth],
  )

  useEffect(() => {
    const loadLogs = async () => {
      setIsLoading(true)
      setLoadError(null)
      try {
        const response = await fetch(`${API_BASE}/api/time-logs`)
        if (!response.ok) {
          throw new Error('Failed to load time logs.')
        }
        const data = (await response.json()) as TimeLogApi[]
        const mapped = data.map((log) => {
          const durationMinutes = Math.round(log.duration * 60)
          return {
            id: log.id,
            date: log.logDate,
            timeFrom: log.timeFrom,
            timeTo: log.timeTo,
            type: log.type,
            description: log.description,
            remark: log.remark ?? '',
            assignedFrom: log.assignedFrom ?? '',
            durationMinutes,
          }
        })
        setLogs(mapped)
      } catch (error) {
        setLoadError('Unable to load time logs. Check the API connection.')
      } finally {
        setIsLoading(false)
      }
    }

    loadLogs()
  }, [])

  const handleChange = (
    event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>,
  ) => {
    const { name, value } = event.target
    setForm((prev) => ({ ...prev, [name]: value }))
    setFormError(null)
  }

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    if (!form.date || !form.timeFrom || !form.timeTo) {
      setFormError('Please fill out the date and time fields.')
      return
    }

    if (durationMinutes === null) {
      setFormError(durationResult.error ?? 'Time to must be later than time from.')
      return
    }

    setIsSubmitting(true)

    try {
      const response = await fetch(`${API_BASE}/api/time-logs`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          logDate: form.date,
          timeFrom: form.timeFrom,
          timeTo: form.timeTo,
          type: form.type,
          description: form.description.trim(),
          remark: form.remark.trim() || undefined,
          assignedFrom: form.assignedFrom.trim() || undefined,
        }),
      })

      if (!response.ok) {
        throw new Error('Failed to save log.')
      }

      const saved = (await response.json()) as TimeLogApi
      const durationMinutes = Math.round(saved.duration * 60)
      const newLog: TimeLog = {
        id: saved.id,
        date: saved.logDate,
        timeFrom: saved.timeFrom,
        timeTo: saved.timeTo,
        type: saved.type,
        description: saved.description,
        remark: saved.remark ?? '',
        assignedFrom: saved.assignedFrom ?? '',
        durationMinutes,
      }

      setLogs((prev) => [newLog, ...prev])
      setForm({ ...initialFormState, date: form.date })
      setFormError(null)
    } catch (error) {
      setFormError('Unable to save log. Please try again.')
    } finally {
      setIsSubmitting(false)
    }
  }

  const isSubmitDisabled = durationMinutes === null || isSubmitting

  const buildCsv = () => {
    const header = ['Month', 'Total (HH:MM)', 'Functional', 'Support', 'Development', 'Entries']
    const rows = filteredSummary.map((month) => [
      month.month,
      formatMinutes(month.totalMinutes),
      formatMinutes(month.byType.Functional),
      formatMinutes(month.byType.Support),
      formatMinutes(month.byType.Development),
      String(month.count),
    ])

    const escapeValue = (value: string) => `"${value.replace(/"/g, '""')}"`

    return [header, ...rows]
      .map((row) => row.map((value) => escapeValue(value)).join(','))
      .join('\n')
  }

  const handleExport = () => {
    if (filteredSummary.length === 0) {
      setExportError('No monthly summary data to export yet.')
      return
    }

    setExportError(null)
    setIsExporting(true)

    try {
      const csv = buildCsv()
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
      const url = URL.createObjectURL(blob)
      const anchor = document.createElement('a')
      anchor.href = url
      anchor.download = `monthly-summary-${selectedMonth === 'all' ? getToday() : selectedMonth}.csv`
      anchor.click()
      URL.revokeObjectURL(url)
    } catch (error) {
      setExportError('Unable to export CSV. Please try again.')
    } finally {
      setIsExporting(false)
    }
  }

  const handleDetailExport = () => {
    if (filteredLogs.length === 0) {
      setExportError('No detailed logs to export for the selected month.')
      return
    }

    setExportError(null)
    setIsExporting(true)

    try {
      const header = [
        'Date',
        'Time From',
        'Time To',
        'Type',
        'Description',
        'Remark',
        'Assigned From',
        'Duration (HH:MM)',
      ]
      const rows = filteredLogs.map((log) => [
        log.date,
        log.timeFrom,
        log.timeTo,
        log.type,
        log.description,
        log.remark,
        log.assignedFrom,
        formatMinutes(log.durationMinutes),
      ])

      const escapeValue = (value: string) => `"${value.replace(/"/g, '""')}"`
      const csv = [header, ...rows]
        .map((row) => row.map((value) => escapeValue(value ?? '')).join(','))
        .join('\n')

      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
      const url = URL.createObjectURL(blob)
      const anchor = document.createElement('a')
      anchor.href = url
      anchor.download = `time-log-details-${selectedMonth === 'all' ? getToday() : selectedMonth}.csv`
      anchor.click()
      URL.revokeObjectURL(url)
    } catch (error) {
      setExportError('Unable to export details. Please try again.')
    } finally {
      setIsExporting(false)
    }
  }

  return (
    <div className="app">
      <header className="app__header">
        <div>
          <p className="app__eyebrow">Time Log</p>
          <h1>Office Work Tracker</h1>
          <p className="app__subtitle">
            Log daily work hours and review monthly summaries at a glance.
          </p>
        </div>
        <div className="app__total">
          <span>Total Logged</span>
          <strong>{formatMinutes(totalMinutes)}</strong>
        </div>
      </header>

      <main className="app__grid">
        <div className="app__row app__row--split">
          <section className="card">
            <div className="card__header">
              <h2>New time log</h2>
              <p>Duration auto-calculates when you select the time range.</p>
            </div>
            <form className="form" onSubmit={handleSubmit}>
              <div className="form__row">
                <label>
                  Date
                  <input
                    type="date"
                    name="date"
                    value={form.date}
                    onChange={handleChange}
                    required
                  />
                </label>
                <label>
                  Time from
                  <input
                    type="time"
                    name="timeFrom"
                    value={form.timeFrom}
                    onChange={handleChange}
                    required
                  />
                </label>
                <label>
                  Time to
                  <input
                    type="time"
                    name="timeTo"
                    value={form.timeTo}
                    onChange={handleChange}
                    required
                  />
                </label>
              </div>
              <div className="form__row">
                <label>
                  Type
                  <select name="type" value={form.type} onChange={handleChange}>
                    {LOG_TYPES.map((type) => (
                      <option key={type} value={type}>
                        {type}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  Assigned from
                  <input
                    type="text"
                    name="assignedFrom"
                    value={form.assignedFrom}
                    onChange={handleChange}
                    placeholder="Team lead, client, or project"
                  />
                </label>
                <label className="form__duration">
                  Duration
                  <div className="pill">
                    {durationMinutes ? `${formatMinutes(durationMinutes)} hrs` : '--:--'}
                  </div>
                </label>
              </div>
              <div className="form__row">
                <label className="form__grow">
                  Description
                  <textarea
                    name="description"
                    value={form.description}
                    onChange={handleChange}
                    placeholder="What was accomplished during this time?"
                    rows={3}
                  />
                </label>
                <label className="form__grow">
                  Remark
                  <textarea
                    name="remark"
                    value={form.remark}
                    onChange={handleChange}
                    placeholder="Optional notes or follow-up items"
                    rows={3}
                  />
                </label>
              </div>
              {formError && <p className="form__error">{formError}</p>}
              {isSubmitting && <p className="form__status">Saving log entry...</p>}
              <div className="form__actions">
                <button type="submit" disabled={isSubmitDisabled}>
                  {isSubmitting ? 'Saving...' : 'Add log'}
                </button>
                <span className="form__hint">
                  {durationMinutes === null
                    ? 'Select a valid time range to enable submission.'
                    : 'Ready to save.'}
                </span>
              </div>
            </form>
          </section>

          <section className="card">
            <div className="card__header">
              <h2>Recent logs</h2>
              <p>Newest entries appear first.</p>
            </div>
            {isLoading ? (
              <div className="empty">
                <h3>Loading logs...</h3>
                <p>Fetching entries from the database.</p>
              </div>
            ) : loadError ? (
              <div className="empty empty--error">
                <h3>Unable to load logs</h3>
                <p>{loadError}</p>
              </div>
            ) : logs.length === 0 ? (
              <div className="empty">
                <h3>No logs yet</h3>
                <p>Start by adding a time entry to populate this list.</p>
              </div>
            ) : (
              <div className="table-wrapper">
                <table>
                  <thead>
                    <tr>
                      <th>Date</th>
                      <th>Time</th>
                      <th>Type</th>
                      <th>Description</th>
                      <th>Remark</th>
                      <th>Assigned from</th>
                      <th>Duration</th>
                    </tr>
                  </thead>
                  <tbody>
                    {logs.map((log) => (
                      <tr key={log.id}>
                        <td>{log.date}</td>
                        <td>
                          {log.timeFrom} - {log.timeTo}
                        </td>
                        <td>
                          <span className={`badge badge--${log.type.toLowerCase()}`}>{log.type}</span>
                        </td>
                        <td>{log.description || '—'}</td>
                        <td>{log.remark || '—'}</td>
                        <td>{log.assignedFrom || '—'}</td>
                        <td>{formatMinutes(log.durationMinutes)} hrs</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>

        <div className="app__row">
          <section className="card">
            <div className="card__header">
              <div>
                <h2>Monthly summary</h2>
                <p>Aggregated hours per month with a type breakdown.</p>
              </div>
              <div className="card__actions">
                <label className="select">
                  <span>Month</span>
                  <select
                    value={selectedMonth}
                    onChange={(event) => setSelectedMonth(event.target.value)}
                  >
                    <option value="all">All</option>
                    {monthOptions
                      .filter((month) => month !== 'all')
                      .map((month) => (
                        <option key={month} value={month}>
                          {month}
                        </option>
                      ))}
                  </select>
                </label>
                <button
                  type="button"
                  className="button--ghost"
                  onClick={handleExport}
                  disabled={isExporting}
                >
                  {isExporting ? 'Exporting...' : 'Export Summary'}
                </button>
                <button
                  type="button"
                  className="button--ghost"
                  onClick={handleDetailExport}
                  disabled={isExporting}
                >
                  {isExporting ? 'Exporting...' : 'Download Details'}
                </button>
              </div>
            </div>
            {exportError && <p className="form__error">{exportError}</p>}
            {isLoading ? (
              <div className="empty">
                <h3>Loading summaries...</h3>
                <p>Aggregating monthly totals.</p>
              </div>
            ) : loadError ? (
              <div className="empty empty--error">
                <h3>Unable to load summaries</h3>
                <p>{loadError}</p>
              </div>
            ) : filteredSummary.length === 0 ? (
              <div className="empty">
                <h3>No summaries yet</h3>
                <p>Log work hours to see a monthly roll-up.</p>
              </div>
            ) : (
              <div className="table-wrapper">
                <table>
                  <thead>
                    <tr>
                      <th>Month</th>
                      <th>Total</th>
                      <th>Functional</th>
                      <th>Support</th>
                      <th>Development</th>
                      <th>Entries</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredSummary.map((month) => (
                      <tr key={month.month}>
                        <td>{month.month}</td>
                        <td>{formatMinutes(month.totalMinutes)} hrs</td>
                        <td>{formatMinutes(month.byType.Functional)} hrs</td>
                        <td>{formatMinutes(month.byType.Support)} hrs</td>
                        <td>{formatMinutes(month.byType.Development)} hrs</td>
                        <td>{month.count}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      </main>
    </div>
  )
}

export default App
