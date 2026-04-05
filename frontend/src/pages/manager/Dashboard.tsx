import { useState, useEffect } from 'react'
import { Layout } from '../../components/shared/Layout'
import { api } from '../../lib/api'

interface EmployeeSummary {
  user_id: string
  name: string
  total_planned: number
  total_real: number
}

interface Alert {
  type: 'red' | 'yellow'
  message: string
  user_id: string
  name: string
  date: string
}

export default function ManagerDashboard() {
  const [employees, setEmployees] = useState<EmployeeSummary[]>([])
  const [alerts, setAlerts] = useState<Alert[]>([])
  const [isLoading, setIsLoading] = useState(true)

  const getWeekRange = () => {
    const today = new Date()
    const day = today.getDay()
    const diff = day === 0 ? -6 : 1 - day
    const monday = new Date(today)
    monday.setDate(today.getDate() + diff)
    const sunday = new Date(monday)
    sunday.setDate(monday.getDate() + 6)
    return {
      from: monday.toISOString().split('T')[0],
      to: sunday.toISOString().split('T')[0]
    }
  }

  const fetchData = async () => {
    const { from, to } = getWeekRange()
    try {
      const [employeesData, alertsData] = await Promise.all([
        api.get(`/api/reports/by-employee?from=${from}&to=${to}`),
        api.get('/api/reports/alerts')
      ])
      setEmployees(employeesData)
      setAlerts(alertsData)
    } catch (err) {
      console.error(err)
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => { fetchData() }, [])

  const totalPlanned = employees.reduce((sum, e) => sum + e.total_planned, 0)
  const totalReal = employees.reduce((sum, e) => sum + e.total_real, 0)
  const redAlerts = alerts.filter(a => a.type === 'red')
  const yellowAlerts = alerts.filter(a => a.type === 'yellow')

const getEmployeeStatus = (emp: EmployeeSummary) => {
  const hasRed = redAlerts.some(a => a.user_id === emp.user_id)
  const hasYellow = yellowAlerts.some(a => a.user_id === emp.user_id)
  if (hasRed) return { label: 'Exceso de horas', color: 'bg-red-100 text-red-800' }
  if (hasYellow) return { label: 'Advertencia', color: 'bg-yellow-100 text-yellow-800' }
  return { label: 'Cumplido', color: 'bg-green-100 text-green-800' }
}

  return (
    <Layout>
      <div>
        <h1 className="text-2xl font-bold text-gray-900 mb-2">Dashboard</h1>
        <p className="text-gray-500 text-sm mb-6">Resumen de la semana actual</p>

        {isLoading ? (
          <div className="flex justify-center py-12">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-800" />
          </div>
        ) : (
          <>
            {/* Tarjetas resumen */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
              <div className="bg-white rounded-xl border border-gray-200 p-5">
                <p className="text-sm text-gray-500">Horas planificadas</p>
                <p className="text-3xl font-bold text-gray-900 mt-1">{totalPlanned.toFixed(1)}</p>
                <p className="text-xs text-gray-400 mt-1">Esta semana</p>
              </div>
              <div className="bg-white rounded-xl border border-gray-200 p-5">
                <p className="text-sm text-gray-500">Horas reales</p>
                <p className="text-3xl font-bold text-gray-900 mt-1">{totalReal.toFixed(1)}</p>
                <p className="text-xs text-gray-400 mt-1">Esta semana</p>
              </div>
              <div className="bg-white rounded-xl border border-red-200 p-5">
                <p className="text-sm text-gray-500">Alertas rojas</p>
                <p className="text-3xl font-bold text-red-600 mt-1">{redAlerts.length}</p>
                <p className="text-xs text-gray-400 mt-1">Exceso de horas</p>
              </div>
              <div className="bg-white rounded-xl border border-yellow-200 p-5">
                <p className="text-sm text-gray-500">Alertas amarillas</p>
                <p className="text-3xl font-bold text-yellow-600 mt-1">{yellowAlerts.length}</p>
                <p className="text-xs text-gray-400 mt-1">Sin registro</p>
              </div>
            </div>

            {/* Alertas activas */}
            {alerts.length > 0 && (
              <div className="mb-8">
                <h2 className="text-lg font-semibold text-gray-900 mb-3">Alertas activas</h2>
                <div className="space-y-2">
                  {alerts.map((alert, i) => (
                    <div
                      key={i}
                      className={`flex items-center gap-3 px-4 py-3 rounded-lg border ${
                        alert.type === 'red'
                          ? 'bg-red-50 border-red-200 text-red-800'
                          : 'bg-yellow-50 border-yellow-200 text-yellow-800'
                      }`}
                    >
                      <span>{alert.type === 'red' ? '🔴' : '🟡'}</span>
                      <span className="text-sm">{alert.message}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Tabla de empleados */}
            <div>
              <h2 className="text-lg font-semibold text-gray-900 mb-3">Estado del equipo</h2>
              <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
                <table className="w-full">
                  <thead className="bg-gray-50 border-b border-gray-200">
                    <tr>
                      <th className="text-left px-6 py-3 text-xs font-medium text-gray-500 uppercase">Empleado</th>
                      <th className="text-left px-6 py-3 text-xs font-medium text-gray-500 uppercase">Planificadas</th>
                      <th className="text-left px-6 py-3 text-xs font-medium text-gray-500 uppercase">Reales</th>
                      <th className="text-left px-6 py-3 text-xs font-medium text-gray-500 uppercase">Diferencia</th>
                      <th className="text-left px-6 py-3 text-xs font-medium text-gray-500 uppercase">Estado</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {employees.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="text-center py-8 text-gray-400 text-sm">
                          No hay datos para esta semana
                        </td>
                      </tr>
                    ) : (
                      employees.map((emp) => {
                        const status = getEmployeeStatus(emp)
                        const diff = emp.total_real - emp.total_planned
                        return (
                          <tr key={emp.user_id} className="hover:bg-gray-50">
                            <td className="px-6 py-4 text-sm font-medium text-gray-900">{emp.name}</td>
                            <td className="px-6 py-4 text-sm text-gray-600">{emp.total_planned.toFixed(1)} hs</td>
                            <td className="px-6 py-4 text-sm text-gray-600">{emp.total_real.toFixed(1)} hs</td>
                            <td className={`px-6 py-4 text-sm font-medium ${diff >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                              {diff >= 0 ? '+' : ''}{diff.toFixed(1)} hs
                            </td>
                            <td className="px-6 py-4">
                              <span className={`px-2 py-1 rounded-full text-xs font-medium ${status.color}`}>
                                {status.label}
                              </span>
                            </td>
                          </tr>
                        )
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}
      </div>
    </Layout>
  )
}