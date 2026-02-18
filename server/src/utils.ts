import type { LogType, TimeLogInput } from './types.js'

const TIME_PATTERN = /^([01]\d|2[0-3]):([0-5]\d)$/

export const calculateDurationHours = (timeFrom: string, timeTo: string) => {
  const fromMatch = TIME_PATTERN.exec(timeFrom)
  const toMatch = TIME_PATTERN.exec(timeTo)

  if (!fromMatch || !toMatch) {
    return { duration: null, error: 'Time must be in HH:MM format.' }
  }

  const fromMinutes = Number(fromMatch[1]) * 60 + Number(fromMatch[2])
  const toMinutes = Number(toMatch[1]) * 60 + Number(toMatch[2])

  if (toMinutes <= fromMinutes) {
    return { duration: null, error: 'Time to must be later than time from.' }
  }

  const durationMinutes = toMinutes - fromMinutes

  if (durationMinutes > 24 * 60) {
    return { duration: null, error: 'Duration cannot exceed 24 hours.' }
  }

  const durationHours = Number((durationMinutes / 60).toFixed(2))
  return { duration: durationHours }
}

export const normalizeInput = (input: TimeLogInput) => ({
  logDate: input.logDate,
  timeFrom: input.timeFrom,
  timeTo: input.timeTo,
  type: input.type,
  description: input.description.trim(),
  remark: input.remark?.trim() || null,
  assignedFrom: input.assignedFrom?.trim() || null,
})

export const isValidLogType = (value: string): value is LogType =>
  value === 'Functional' || value === 'Support' || value === 'Development'
