export type LogType = 'Functional' | 'Support' | 'Development'

export interface TimeLog {
  id: number
  date: string
  timeFrom: string
  timeTo: string
  type: LogType
  description: string
  remark: string
  assignedFrom: string
  durationMinutes: number
}

export interface LogFormState {
  date: string
  timeFrom: string
  timeTo: string
  type: LogType
  description: string
  remark: string
  assignedFrom: string
}

export const LOG_TYPES: LogType[] = ['Functional', 'Support', 'Development']
