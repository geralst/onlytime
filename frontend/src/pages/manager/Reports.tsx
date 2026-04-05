import { useState } from 'react'
import { Layout } from '../../components/shared/Layout'
import { api } from '../../lib/api'
import ExcelJS from 'exceljs'
import jsPDF from 'jspdf'
import autoTable from 'jspdf-autotable'

interface EmployeeReport {
  user_id: string
  name: string
  total_planned: number
  total_real: number
}

interface ClientReport {
  client_id: string
  name: string
  total_planned: number
  total_real: number
}

interface ComparisonReport {
  user_id: string
  name: string
  total_planned: number
  total_real: number
  difference: number
  percentage: number
}

type TabType = 'employee' | 'client' | 'comparison'

export default function ManagerReports() {
  const [activeTab, setActiveTab] = useState<TabType>('employee')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [employeeData, setEmployeeData] = useState<EmployeeReport[]>([])
  const [clientData, setClientData] = useState<ClientReport[]>([])
  const [comparisonData, setComparisonData] = useState<ComparisonReport[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')
  const [searched, setSearched] = useState(false)

  const handleSearch = async () => {
    if (!from || !to) {
      setError('Selecciona un rango de fechas')
      return
    }
    setError('')
    setIsLoading(true)
    setSearched(true)
    try {
      const [emp, cli, comp] = await Promise.all([
        api.get(`/api/reports/by-employee?from=${from}&to=${to}`),
        api.get(`/api/reports/by-client?from=${from}&to=${to}`),
        api.get(`/api/reports/comparison?from=${from}&to=${to}`)
      ])
      setEmployeeData(emp)
      setClientData(cli)
      setComparisonData(comp)
    } catch (err: any) {
      setError(err.message)
    } finally {
      setIsLoading(false)
    }
  }

  const exportExcel = async () => {
    const workbook = new ExcelJS.Workbook()
    const sheet = workbook.addWorksheet('Reporte')

    if (activeTab === 'employee') {
      sheet.columns = [
        { header: 'Empleado', key: 'name', width: 30 },
        { header: 'Horas Planificadas', key: 'total_planned', width: 20 },
        { header: 'Horas Reales', key: 'total_real', width: 20 }
      ]
      employeeData.forEach(row => sheet.addRow(row))
    } else if (activeTab === 'client') {
      sheet.columns = [
        { header: 'Cliente', key: 'name', width: 30 },
        { header: 'Horas Planificadas', key: 'total_planned', width: 20 },
        { header: 'Horas Reales', key: 'total_real', width: 20 }
      ]
      clientData.forEach(row => sheet.addRow(row))
    } else {
      sheet.columns = [
        { header: 'Empleado', key: 'name', width: 30 },
        { header: 'Planificadas', key: 'total_planned', width: 15 },
        { header: 'Reales', key: 'total_real', width: 15 },
        { header: 'Diferencia', key: 'difference', width: 15 },
        { header: '% Cumplimiento', key: 'percentage', width: 15 }
      ]
      comparisonData.forEach(row => sheet.addRow(row))
    }

    // Estilo encabezado
    sheet.getRow(1).font = { bold: true }
    sheet.getRow(1).fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FF1E40AF' }
    }
    sheet.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } }

    const buffer = await workbook.xlsx.writeBuffer()
    const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `reporte_${activeTab}_${from}_${to}.xlsx`
    a.click()
    URL.revokeObjectURL(url)
  }

  const exportPDF = () => {
    const doc = new jsPDF()

    doc.setFontSize(16)
    doc.setTextColor(30, 64, 175)
    doc.text('OnlyTime — Reporte de horas', 14, 20)

    doc.setFontSize(10)
    doc.setTextColor(100)
    doc.text(`Período: ${from} al ${to}`, 14, 28)
    doc.text(`Generado: ${new Date().toLocaleDateString()}`, 14, 34)

    let headers: string[][] = []
    let rows: string[][] = []

    if (activeTab === 'employee') {
      headers = [['Empleado', 'Planificadas', 'Reales']]
      rows = employeeData.map(e => [e.name, `${e.total_planned.toFixed(1)} hs`, `${e.total_real.toFixed(1)} hs`])
    } else if (activeTab === 'client') {
      headers = [['Cliente', 'Planificadas', 'Reales']]
      rows = clientData.map(c => [c.name, `${c.total_planned.toFixed(1)} hs`, `${c.total_real.toFixed(1)} hs`])
    } else {
      headers = [['Empleado', 'Planificadas', 'Reales', 'Diferencia', '% Cumplimiento']]
      rows = comparisonData.map(c => [
        c.name,
        `${c.total_planned.toFixed(1)} hs`,
        `${c.total_real.toFixed(1)} hs`,
        `${c.difference >= 0 ? '+' : ''}${c.difference.toFixed(1)} hs`,
        `${c.percentage}%`
      ])
    }

    autoTable(doc, {
      head: headers,
      body: rows,
      startY: 42,
      headStyles: { fillColor: [30, 64, 175] }
    })

    doc.save(`reporte_${activeTab}_${from}_${to}.pdf`)
  }

  const tabs: { key: TabType; label: string }[] = [
    { key: 'employee', label: 'Por empleado' },
    { key: 'client', label: 'Por cliente' },
    { key: 'comparison', label: 'Planificado vs Real' }
  ]

  return (
    <Layout>
      <div>
        <h1 className="text-2xl font-bold text-gray-900 mb-2">Reportes</h1>
        <p className="text-gray-500 text-sm mb-6">Analiza las horas del equipo por período</p>

        {/* Filtros */}
        <div className="bg-white rounded-xl border border-gray-200 p-5 mb-6">
          <div className="flex flex-wrap gap-4 items-end">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Desde</label>
              <input
                type="date"
                value={from}
                onChange={e => setFrom(e.target.value)}
                className="px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Hasta</label>
              <input
                type="date"
                value={to}
                onChange={e => setTo(e.target.value)}
                className="px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
              />
            </div>
            <button
              onClick={handleSearch}
              disabled={isLoading}
              className="px-5 py-2 bg-primary-800 hover:bg-primary-700 disabled:bg-gray-300 text-white rounded-lg text-sm font-medium transition-colors"
            >
              {isLoading ? 'Buscando...' : 'Buscar'}
            </button>
            {searched && (
              <div className="flex gap-2 ml-auto">
                <button
                  onClick={exportExcel}
                  className="px-4 py-2 border border-green-600 text-green-700 hover:bg-green-50 rounded-lg text-sm font-medium transition-colors"
                >
                  📊 Exportar Excel
                </button>
                <button
                  onClick={exportPDF}
                  className="px-4 py-2 border border-red-500 text-red-600 hover:bg-red-50 rounded-lg text-sm font-medium transition-colors"
                >
                  📄 Exportar PDF
                </button>
              </div>
            )}
          </div>
          {error && <p className="text-red-600 text-sm mt-3">{error}</p>}
        </div>

        {/* Tabs */}
        {searched && (
          <>
            <div className="flex gap-1 mb-4 bg-gray-100 p-1 rounded-lg w-fit">
              {tabs.map(tab => (
                <button
                  key={tab.key}
                  onClick={() => setActiveTab(tab.key)}
                  className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                    activeTab === tab.key
                      ? 'bg-white text-primary-800 shadow-sm'
                      : 'text-gray-500 hover:text-gray-700'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Tabla por empleado */}
            {activeTab === 'employee' && (
              <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
                <table className="w-full">
                  <thead className="bg-gray-50 border-b border-gray-200">
                    <tr>
                      <th className="text-left px-6 py-3 text-xs font-medium text-gray-500 uppercase">Empleado</th>
                      <th className="text-left px-6 py-3 text-xs font-medium text-gray-500 uppercase">Planificadas</th>
                      <th className="text-left px-6 py-3 text-xs font-medium text-gray-500 uppercase">Reales</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {employeeData.length === 0 ? (
                      <tr><td colSpan={3} className="text-center py-8 text-gray-400 text-sm">Sin datos</td></tr>
                    ) : (
                      employeeData.map(emp => (
                        <tr key={emp.user_id} className="hover:bg-gray-50">
                          <td className="px-6 py-4 text-sm font-medium text-gray-900">{emp.name}</td>
                          <td className="px-6 py-4 text-sm text-gray-600">{emp.total_planned.toFixed(1)} hs</td>
                          <td className="px-6 py-4 text-sm text-gray-600">{emp.total_real.toFixed(1)} hs</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            )}

            {/* Tabla por cliente */}
            {activeTab === 'client' && (
              <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
                <table className="w-full">
                  <thead className="bg-gray-50 border-b border-gray-200">
                    <tr>
                      <th className="text-left px-6 py-3 text-xs font-medium text-gray-500 uppercase">Cliente</th>
                      <th className="text-left px-6 py-3 text-xs font-medium text-gray-500 uppercase">Planificadas</th>
                      <th className="text-left px-6 py-3 text-xs font-medium text-gray-500 uppercase">Reales</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {clientData.length === 0 ? (
                      <tr><td colSpan={3} className="text-center py-8 text-gray-400 text-sm">Sin datos</td></tr>
                    ) : (
                      clientData.map(cli => (
                        <tr key={cli.client_id} className="hover:bg-gray-50">
                          <td className="px-6 py-4 text-sm font-medium text-gray-900">{cli.name}</td>
                          <td className="px-6 py-4 text-sm text-gray-600">{cli.total_planned.toFixed(1)} hs</td>
                          <td className="px-6 py-4 text-sm text-gray-600">{cli.total_real.toFixed(1)} hs</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            )}

            {/* Tabla comparación */}
            {activeTab === 'comparison' && (
              <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
                <table className="w-full">
                  <thead className="bg-gray-50 border-b border-gray-200">
                    <tr>
                      <th className="text-left px-6 py-3 text-xs font-medium text-gray-500 uppercase">Empleado</th>
                      <th className="text-left px-6 py-3 text-xs font-medium text-gray-500 uppercase">Planificadas</th>
                      <th className="text-left px-6 py-3 text-xs font-medium text-gray-500 uppercase">Reales</th>
                      <th className="text-left px-6 py-3 text-xs font-medium text-gray-500 uppercase">Diferencia</th>
                      <th className="text-left px-6 py-3 text-xs font-medium text-gray-500 uppercase">% Cumplimiento</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {comparisonData.length === 0 ? (
                      <tr><td colSpan={5} className="text-center py-8 text-gray-400 text-sm">Sin datos</td></tr>
                    ) : (
                      comparisonData.map(emp => (
                        <tr key={emp.user_id} className="hover:bg-gray-50">
                          <td className="px-6 py-4 text-sm font-medium text-gray-900">{emp.name}</td>
                          <td className="px-6 py-4 text-sm text-gray-600">{emp.total_planned.toFixed(1)} hs</td>
                          <td className="px-6 py-4 text-sm text-gray-600">{emp.total_real.toFixed(1)} hs</td>
                          <td className={`px-6 py-4 text-sm font-medium ${emp.difference >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                            {emp.difference >= 0 ? '+' : ''}{emp.difference.toFixed(1)} hs
                          </td>
                          <td className="px-6 py-4">
                            <div className="flex items-center gap-2">
                              <div className="flex-1 bg-gray-200 rounded-full h-2 max-w-24">
                                <div
                                  className={`h-2 rounded-full ${emp.percentage >= 90 ? 'bg-green-500' : emp.percentage >= 70 ? 'bg-yellow-500' : 'bg-red-500'}`}
                                  style={{ width: `${Math.min(emp.percentage, 100)}%` }}
                                />
                              </div>
                              <span className="text-sm text-gray-600">{emp.percentage}%</span>
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            )}
          </>
        )}
      </div>
    </Layout>
  )
}