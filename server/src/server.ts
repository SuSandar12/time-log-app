import express from 'express'
import cors from 'cors'
import { listTimeLogs, getTimeLog, createTimeLog, updateTimeLog, deleteTimeLog } from './timeLogs.js'

const app = express()

app.use(
  cors({
    origin: ['http://localhost:5173'],
  }),
)
app.use(express.json())

app.get('/api/time-logs', listTimeLogs)
app.get('/api/time-logs/:id', getTimeLog)
app.post('/api/time-logs', createTimeLog)
app.put('/api/time-logs/:id', updateTimeLog)
app.delete('/api/time-logs/:id', deleteTimeLog)

app.use((err: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error(err)
  res.status(500).json({ message: 'Unexpected server error.' })
})

const port = Number(process.env.PORT ?? 4000)
app.listen(port, () => {
  console.log(`Time Log API running on http://localhost:${port}`)
})
