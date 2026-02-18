export interface DurationResult {
  minutes: number | null
  error?: string
}

const TIME_PATTERN = /^([01]\d|2[0-3]):([0-5]\d)$/

const toMinutes = (time: string) => {
  const match = TIME_PATTERN.exec(time)
  if (!match) {
    return null
  }
  const hours = Number(match[1])
  const minutes = Number(match[2])
  return hours * 60 + minutes
}

export const calculateDurationMinutes = (timeFrom: string, timeTo: string): DurationResult => {
  if (!timeFrom || !timeTo) {
    return { minutes: null, error: 'Start and end time are required.' }
  }

  const fromMinutes = toMinutes(timeFrom)
  const toMinutesValue = toMinutes(timeTo)

  if (fromMinutes === null || toMinutesValue === null) {
    return { minutes: null, error: 'Time must be in HH:MM format.' }
  }

  if (toMinutesValue <= fromMinutes) {
    return { minutes: null, error: 'End time must be later than start time.' }
  }

  const duration = toMinutesValue - fromMinutes

  if (duration > 24 * 60) {
    return { minutes: null, error: 'Duration cannot exceed 24 hours.' }
  }

  return { minutes: duration }
}

export const formatMinutes = (minutes: number) => {
  const hours = Math.floor(minutes / 60)
  const remainder = minutes % 60
  return `${hours}:${remainder.toString().padStart(2, '0')}`
}
