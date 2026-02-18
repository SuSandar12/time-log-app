import type { Request, Response } from 'express'
import { query } from './db.js'
import type { TimeLog, TimeLogInput } from './types.js'
import { calculateDurationHours, isValidLogType, normalizeInput } from './utils.js'

const mapRow = (row: any): TimeLog => ({
  id: row.id,
  logDate: row.log_date,
  timeFrom: row.time_from,
  timeTo: row.time_to,
  duration: Number(row.duration),
  type: row.type,
  description: row.description,
  remark: row.remark ?? null,
  assignedFrom: row.assigned_from ?? null,
  createdAt: row.created_at,
})

export const listTimeLogs = async (req: Request, res: Response) => {
  const month = req.query.month as string | undefined
  let sql = 'SELECT * FROM time_logs'
  const params: Array<string | number> = []

  if (month) {
    sql += ' WHERE log_date BETWEEN ? AND ?'
    params.push(`${month}-01`)
    const lastDay = new Date(`${month}-01T00:00:00Z`)
    lastDay.setMonth(lastDay.getMonth() + 1)
    lastDay.setDate(0)
    params.push(lastDay.toISOString().slice(0, 10))
  }

  sql += ' ORDER BY log_date DESC, time_from DESC'

  const rows = await query<any[]>(sql, params)
  res.json(rows.map(mapRow))
}

export const getTimeLog = async (req: Request, res: Response) => {
  const id = Number(req.params.id)
  if (!Number.isInteger(id)) {
    res.status(400).json({ message: 'Invalid id.' })
    return
  }

  const rows = await query<any[]>('SELECT * FROM time_logs WHERE id = ?', [id])
  if (rows.length === 0) {
    res.status(404).json({ message: 'Time log not found.' })
    return
  }

  res.json(mapRow(rows[0]))
}

const validateInput = (input: TimeLogInput) => {
  if (!input.logDate || !input.timeFrom || !input.timeTo) {
    return 'logDate, timeFrom, and timeTo are required.'
  }
  if (!isValidLogType(input.type)) {
    return 'Type must be Functional, Support, or Development.'
  }
  if (!input.description?.trim()) {
    return 'Description is required.'
  }
  return null
}

export const createTimeLog = async (req: Request, res: Response) => {
  const payload = req.body as TimeLogInput
  const error = validateInput(payload)

  if (error) {
    res.status(400).json({ message: error })
    return
  }

  const { duration, error: durationError } = calculateDurationHours(payload.timeFrom, payload.timeTo)
  if (duration === null) {
    res.status(400).json({ message: durationError })
    return
  }

  const normalized = normalizeInput(payload)
  const sql = `
    INSERT INTO time_logs
    (log_date, time_from, time_to, duration, type, description, remark, assigned_from)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `

  const result = await query<any>(sql, [
    normalized.logDate,
    normalized.timeFrom,
    normalized.timeTo,
    duration,
    normalized.type,
    normalized.description,
    normalized.remark,
    normalized.assignedFrom,
  ])

  const rows = await query<any[]>('SELECT * FROM time_logs WHERE id = ?', [result.insertId])
  res.status(201).json(mapRow(rows[0]))
}

export const updateTimeLog = async (req: Request, res: Response) => {
  const id = Number(req.params.id)
  if (!Number.isInteger(id)) {
    res.status(400).json({ message: 'Invalid id.' })
    return
  }

  const payload = req.body as TimeLogInput
  const error = validateInput(payload)

  if (error) {
    res.status(400).json({ message: error })
    return
  }

  const { duration, error: durationError } = calculateDurationHours(payload.timeFrom, payload.timeTo)
  if (duration === null) {
    res.status(400).json({ message: durationError })
    return
  }

  const normalized = normalizeInput(payload)
  const sql = `
    UPDATE time_logs
    SET log_date = ?,
        time_from = ?,
        time_to = ?,
        duration = ?,
        type = ?,
        description = ?,
        remark = ?,
        assigned_from = ?
    WHERE id = ?
  `

  await query(sql, [
    normalized.logDate,
    normalized.timeFrom,
    normalized.timeTo,
    duration,
    normalized.type,
    normalized.description,
    normalized.remark,
    normalized.assignedFrom,
    id,
  ])

  const rows = await query<any[]>('SELECT * FROM time_logs WHERE id = ?', [id])
  if (rows.length === 0) {
    res.status(404).json({ message: 'Time log not found.' })
    return
  }

  res.json(mapRow(rows[0]))
}

export const deleteTimeLog = async (req: Request, res: Response) => {
  const id = Number(req.params.id)
  if (!Number.isInteger(id)) {
    res.status(400).json({ message: 'Invalid id.' })
    return
  }

  const result = await query<any>('DELETE FROM time_logs WHERE id = ?', [id])
  if (result.affectedRows === 0) {
    res.status(404).json({ message: 'Time log not found.' })
    return
  }

  res.status(204).send()
}
