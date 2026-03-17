import { useState } from 'react'
import './App.css'

type Recall = {
  id: string
  product: string
  brand: string
  reason: string
  status: string
  classification: string
  states: string
  date: string
  agency: string
}

export default function App() {
  const [query, setQuery] = useState('')
  const [recalls, setRecalls] = useState<Recall[]>([])
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function search(limit = 15) {
    setError(null)
    setLoading(true)
    try {
      const params = new URLSearchParams()
      if (query.trim()) params.set('search', query.trim())
      params.set('limit', String(limit))
      const res = await fetch(`/api/recalls?${params.toString()}`)
      if (!res.ok) {
        const data = await res.json().catch(() => ({}))
        throw new Error(data.detail || data.error || `Request failed: ${res.status}`)
      }
      const data = await res.json()
      setRecalls(data.recalls ?? [])
      setTotal(data.total ?? 0)
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
      setRecalls([])
      setTotal(0)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="recall-app">
      <header className="recall-header">
        <h1>Food Recall Lookup</h1>
        <p className="recall-subtitle">Search FDA food recalls (US). Data from openFDA.</p>
      </header>

      <section className="recall-search">
        <div className="search-row">
          <input
            type="search"
            className="search-input"
            placeholder="e.g. peanut, lettuce, brand name"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && search()}
            aria-label="Search recalls"
          />
          <button type="button" className="search-btn" onClick={() => search()} disabled={loading}>
            {loading ? 'Searching…' : 'Search'}
          </button>
        </div>
        <p className="recall-note">Leave search blank to see recent recalls.</p>
      </section>

      {error && (
        <div className="recall-error" role="alert">
          {error}
        </div>
      )}

      <section className="recall-results" aria-live="polite">
        {recalls.length > 0 && (
          <p className="recall-count">Showing {recalls.length} of {total} result{total !== 1 ? 's' : ''}.</p>
        )}
        <ul className="recall-list">
          {recalls.map((r) => (
            <li key={r.id} className="recall-card">
              <div className="recall-card-head">
                <span className="recall-id">{r.id}</span>
                <span className="recall-class">{r.classification}</span>
                <span className="recall-status">{r.status}</span>
              </div>
              <div className="recall-product">{r.product || '—'}</div>
              {r.brand && <div className="recall-brand">Firm: {r.brand}</div>}
              <div className="recall-reason">{r.reason}</div>
              {r.states && <div className="recall-states">Distribution: {r.states}</div>}
              {r.date && <div className="recall-date">Initiated: {r.date}</div>}
            </li>
          ))}
        </ul>
        {!loading && recalls.length === 0 && !error && (
          <p className="recall-empty">Enter a search term and click Search, or search with a blank box for recent recalls.</p>
        )}
      </section>

      <footer className="recall-footer">
        <p>Data from <a href="https://open.fda.gov/apis/food/enforcement/" target="_blank" rel="noopener noreferrer">FDA openFDA Food Enforcement API</a>. Informational only.</p>
      </footer>
    </div>
  )
}
