export type LogType = 'Functional' | 'Support' | 'Development'

export interface TimeLog {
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

export interface TimeLogInput {
  logDate: string
  timeFrom: string
  timeTo: string
  type: LogType
  description: string
  remark?: string
  assignedFrom?: string
}
