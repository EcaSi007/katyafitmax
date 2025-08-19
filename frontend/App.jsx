import React, { useState, useEffect } from 'react'

const API_BASE = import.meta.env.VITE_API_BASE || 'http://localhost:8000'

export default function App() {
  // Nutrition
  const [file, setFile] = useState(null)
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState(null)
  const [error, setError] = useState(null)

  // Workouts
  const [workouts, setWorkouts] = useState([])
  const [wForm, setWForm] = useState({ date_iso: '', exercise: '', sets: 3, reps: 10, weight_kg: '', rpe: '', notes: '' })

  useEffect(() => { fetchWorkouts() }, [])

  async function fetchWorkouts(){
    try {
      const res = await fetch(`${API_BASE}/workouts`)
      const data = await res.json()
      setWorkouts(data)
    } catch (e) { /* ignore */ }
  }

  const onSubmitImage = async (e) => {
    e.preventDefault()
    if (!file) return
    setLoading(true)
    setError(null)
    setResult(null)
    const form = new FormData()
    form.append('image', file)
    try {
      const res = await fetch(`${API_BASE}/analyze`, { method: 'POST', body: form })
      if (!res.ok) throw new Error(`Server error: ${res.status}`)
      const data = await res.json()
      setResult(data)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  const onCreateWorkout = async (e) => {
    e.preventDefault()
    const payload = { ...wForm, sets: Number(wForm.sets), reps: Number(wForm.reps), weight_kg: wForm.weight_kg ? Number(wForm.weight_kg) : null, rpe: wForm.rpe ? Number(wForm.rpe) : null }
    try {
      const res = await fetch(`${API_BASE}/workouts`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) })
      if (!res.ok) throw new Error('Failed to save workout')
      setWForm({ date_iso: '', exercise: '', sets: 3, reps: 10, weight_kg: '', rpe: '', notes: '' })
      fetchWorkouts()
    } catch (e) { alert(e.message) }
  }

  return (
    <div style={{ maxWidth: 860, margin: '40px auto', fontFamily: 'ui-sans-serif, system-ui', padding: '0 16px' }}>
      <h1>AI Fitness MVP</h1>
      <p>Upload a food photo to estimate calories & macros. Track your workouts below.</p>

      <section style={{ padding: 16, border: '1px solid #eee', borderRadius: 12, marginBottom: 24 }}>
        <h2>Nutrition — Photo Analyzer</h2>
        <form onSubmit={onSubmitImage}>
          <input type="file" accept="image/*" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
          <button type="submit" disabled={!file || loading} style={{ marginLeft: 12 }}>
            {loading ? 'Analyzing…' : 'Analyze'}
          </button>
        </form>
        {error && <p style={{ color: 'red' }}>{error}</p>}
        {result && (
          <div style={{ marginTop: 16 }}>
            <p><strong>Description:</strong> {result.description || '—'}</p>
            <ul>
              <li><strong>Calories:</strong> {fmt(result.calories)} kcal</li>
              <li><strong>Protein:</strong> {fmt(result.protein_g)} g</li>
              <li><strong>Fat:</strong> {fmt(result.fat_g)} g</li>
              <li><strong>Carbs:</strong> {fmt(result.carbs_g)} g</li>
            </ul>
            {result.image_name && <p style={{ opacity: 0.7 }}>File: {result.image_name}</p>}
          </div>
        )}
      </section>

      <section style={{ padding: 16, border: '1px solid #eee', borderRadius: 12 }}>
        <h2>Workouts</h2>
        <form onSubmit={onCreateWorkout} style={{ display: 'grid', gridTemplateColumns: 'repeat(6, 1fr)', gap: 8 }}>
          <input required placeholder="Date (YYYY-MM-DD)" value={wForm.date_iso} onChange={e=>setWForm({...wForm, date_iso:e.target.value})} />
          <input required placeholder="Exercise" value={wForm.exercise} onChange={e=>setWForm({...wForm, exercise:e.target.value})} />
          <input required type="number" placeholder="Sets" value={wForm.sets} onChange={e=>setWForm({...wForm, sets:e.target.value})} />
          <input required type="number" placeholder="Reps" value={wForm.reps} onChange={e=>setWForm({...wForm, reps:e.target.value})} />
          <input type="number" placeholder="Weight (kg)" value={wForm.weight_kg} onChange={e=>setWForm({...wForm, weight_kg:e.target.value})} />
          <input type="number" placeholder="RPE" value={wForm.rpe} onChange={e=>setWForm({...wForm, rpe:e.target.value})} />
          <input style={{ gridColumn: '1 / -1' }} placeholder="Notes" value={wForm.notes} onChange={e=>setWForm({...wForm, notes:e.target.value})} />
          <button style={{ gridColumn: '1 / -1' }} type="submit">Save workout</button>
        </form>

        <div style={{ marginTop: 16 }}>
          {workouts.length === 0 ? (
            <p>No workouts yet.</p>
          ) : (
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr>
                  <th align="left">Date</th>
                  <th align="left">Exercise</th>
                  <th>Sets</th>
                  <th>Reps</th>
                  <th>Weight (kg)</th>
                  <th>RPE</th>
                  <th align="left">Notes</th>
                </tr>
              </thead>
              <tbody>
                {workouts.map(w => (
                  <tr key={w.id}>
                    <td>{w.date_iso}</td>
                    <td>{w.exercise}</td>
                    <td style={{ textAlign: 'center' }}>{w.sets}</td>
                    <td style={{ textAlign: 'center' }}>{w.reps}</td>
                    <td style={{ textAlign: 'center' }}>{fmt(w.weight_kg)}</td>
                    <td style={{ textAlign: 'center' }}>{fmt(w.rpe)}</td>
                    <td>{w.notes || ''}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </section>
    </div>
  )
}

function fmt(x){
  if (x === null || x === undefined || x === '') return '—'
  const n = Number(x)
  if (Number.isNaN(n)) return '—'
  return (Math.abs(n - Math.round(n)) < 1e-6) ? String(Math.round(n)) : String(n)
}
