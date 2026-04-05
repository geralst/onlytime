import { useState, useEffect } from 'react'
import { Layout } from '../../components/shared/Layout'
import { api } from '../../lib/api'

interface Client {
  id: string
  name: string
  description: string
  is_active: boolean
  created_at: string
}

interface Profile {
  id: string
  name: string
  role: string
}

interface Assignment {
  user_id: string
  client_id: string
}

interface NewClient {
  name: string
  description: string
}

export default function AdminClients() {
  const [clients, setClients] = useState<Client[]>([])
  const [staff, setStaff] = useState<Profile[]>([])
  const [assignments, setAssignments] = useState<Assignment[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [showAssignModal, setShowAssignModal] = useState(false)
  const [editingClient, setEditingClient] = useState<Client | null>(null)
  const [selectedClient, setSelectedClient] = useState<Client | null>(null)
  const [selectedUserId, setSelectedUserId] = useState('')
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [form, setForm] = useState<NewClient>({ name: '', description: '' })

  const fetchData = async () => {
    try {
      const [clientsData, usersData] = await Promise.all([
        api.get('/api/clients'),
        api.get('/api/users')
      ])
      setClients(clientsData)
      setStaff(usersData.filter((u: Profile) => u.role === 'STAFF'))
    } catch (err: any) {
      setError(err.message)
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => { fetchData() }, [])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    try {
      if (editingClient) {
        await api.put(`/api/clients/${editingClient.id}`, form)
        setSuccess('Cliente actualizado correctamente')
      } else {
        await api.post('/api/clients', form)
        setSuccess('Cliente creado correctamente')
      }
      setShowModal(false)
      setEditingClient(null)
      setForm({ name: '', description: '' })
      fetchData()
    } catch (err: any) {
      setError(err.message)
    }
  }

  const handleEdit = (client: Client) => {
    setEditingClient(client)
    setForm({ name: client.name, description: client.description })
    setShowModal(true)
  }

  const handleDelete = async (id: string) => {
    if (!confirm('¿Estás seguro de eliminar este cliente?')) return
    try {
      await api.delete(`/api/clients/${id}`)
      setSuccess('Cliente eliminado correctamente')
      fetchData()
    } catch (err: any) {
      setError(err.message)
    }
  }

  const handleToggleActive = async (client: Client) => {
    try {
      await api.put(`/api/clients/${client.id}`, { is_active: !client.is_active })
      setSuccess(`Cliente ${client.is_active ? 'desactivado' : 'activado'} correctamente`)
      fetchData()
    } catch (err: any) {
      setError(err.message)
    }
  }

  const openAssignModal = async (client: Client) => {
    setSelectedClient(client)
    setSelectedUserId('')
    try {
      const data = await api.get(`/api/clients/${client.id}/assignments`)
      setAssignments(data)
    } catch {
      setAssignments([])
    }
    setShowAssignModal(true)
  }

  const handleAssign = async () => {
    if (!selectedUserId || !selectedClient) return
    try {
      await api.post(`/api/clients/${selectedClient.id}/assign`, {
        user_id: selectedUserId
      })
      setSuccess('Cliente asignado correctamente')
      const data = await api.get(`/api/clients/${selectedClient.id}/assignments`)
      setAssignments(data)
      setSelectedUserId('')
    } catch (err: any) {
      setError(err.message)
    }
  }

  const handleUnassign = async (userId: string) => {
    if (!selectedClient) return
    try {
      await api.delete(`/api/clients/${selectedClient.id}/assign/${userId}`)
      setSuccess('Asignación eliminada correctamente')
      const data = await api.get(`/api/clients/${selectedClient.id}/assignments`)
      setAssignments(data)
    } catch (err: any) {
      setError(err.message)
    }
  }

  const assignedUserIds = assignments.map(a => a.user_id)
  const unassignedStaff = staff.filter(s => !assignedUserIds.includes(s.id))

  return (
    <Layout>
      <div>
        {/* Header */}
        <div className="flex justify-between items-center mb-6">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Clientes</h1>
            <p className="text-gray-500 text-sm mt-1">{clients.length} clientes registrados</p>
          </div>
          <button
            onClick={() => {
              setEditingClient(null)
              setForm({ name: '', description: '' })
              setShowModal(true)
            }}
            className="bg-primary-800 hover:bg-primary-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors"
          >
            + Nuevo cliente
          </button>
        </div>

        {/* Alertas */}
        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg mb-4 text-sm">
            {error}
          </div>
        )}
        {success && (
          <div className="bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded-lg mb-4 text-sm">
            {success}
          </div>
        )}

        {/* Tabla */}
        {isLoading ? (
          <div className="flex justify-center py-12">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-800" />
          </div>
        ) : (
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
            <table className="w-full">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="text-left px-6 py-3 text-xs font-medium text-gray-500 uppercase">Nombre</th>
                  <th className="text-left px-6 py-3 text-xs font-medium text-gray-500 uppercase">Descripción</th>
                  <th className="text-left px-6 py-3 text-xs font-medium text-gray-500 uppercase">Estado</th>
                  <th className="text-left px-6 py-3 text-xs font-medium text-gray-500 uppercase">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {clients.map((client) => (
                  <tr key={client.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 text-sm font-medium text-gray-900">{client.name}</td>
                    <td className="px-6 py-4 text-sm text-gray-500">{client.description || '—'}</td>
                    <td className="px-6 py-4">
                      <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                        client.is_active
                          ? 'bg-green-100 text-green-800'
                          : 'bg-gray-100 text-gray-600'
                      }`}>
                        {client.is_active ? 'Activo' : 'Inactivo'}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex gap-3">
                        <button
                          onClick={() => openAssignModal(client)}
                          className="text-green-600 hover:text-green-800 text-sm font-medium"
                        >
                          Asignar
                        </button>
                        <button
                          onClick={() => handleEdit(client)}
                          className="text-primary-700 hover:text-primary-900 text-sm font-medium"
                        >
                          Editar
                        </button>
                        <button
                          onClick={() => handleToggleActive(client)}
                          className="text-yellow-600 hover:text-yellow-800 text-sm font-medium"
                        >
                          {client.is_active ? 'Desactivar' : 'Activar'}
                        </button>
                        <button
                          onClick={() => handleDelete(client.id)}
                          className="text-red-600 hover:text-red-800 text-sm font-medium"
                        >
                          Eliminar
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Modal crear/editar cliente */}
        {showModal && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-2xl shadow-xl w-full max-w-md p-6">
              <h2 className="text-lg font-bold text-gray-900 mb-4">
                {editingClient ? 'Editar cliente' : 'Nuevo cliente'}
              </h2>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Nombre</label>
                  <input
                    type="text"
                    value={form.name}
                    onChange={e => setForm({ ...form, name: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Descripción</label>
                  <textarea
                    value={form.description}
                    onChange={e => setForm({ ...form, description: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
                    rows={3}
                  />
                </div>
                {error && <p className="text-red-600 text-sm">{error}</p>}
                <div className="flex gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => { setShowModal(false); setError('') }}
                    className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg text-sm hover:bg-gray-50"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    className="flex-1 px-4 py-2 bg-primary-800 text-white rounded-lg text-sm hover:bg-primary-700"
                  >
                    {editingClient ? 'Guardar cambios' : 'Crear cliente'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Modal asignaciones */}
        {showAssignModal && selectedClient && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-2xl shadow-xl w-full max-w-md p-6">
              <h2 className="text-lg font-bold text-gray-900 mb-1">
                Asignar empleados
              </h2>
              <p className="text-sm text-gray-500 mb-4">{selectedClient.name}</p>

              {/* Asignar nuevo */}
              <div className="flex gap-2 mb-4">
                <select
                  value={selectedUserId}
                  onChange={e => setSelectedUserId(e.target.value)}
                  className="flex-1 px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
                >
                  <option value="">Seleccionar empleado...</option>
                  {unassignedStaff.map(s => (
                    <option key={s.id} value={s.id}>{s.name}</option>
                  ))}
                </select>
                <button
                  onClick={handleAssign}
                  disabled={!selectedUserId}
                  className="px-4 py-2 bg-primary-800 text-white rounded-lg text-sm hover:bg-primary-700 disabled:bg-gray-300"
                >
                  Asignar
                </button>
              </div>

              {/* Lista de asignados */}
              <div className="space-y-2 max-h-48 overflow-y-auto mb-4">
                {assignedUserIds.length === 0 ? (
                  <p className="text-sm text-gray-400 text-center py-4">No hay empleados asignados</p>
                ) : (
                  assignedUserIds.map(userId => {
                    const user = staff.find(s => s.id === userId)
                    return (
                      <div key={userId} className="flex items-center justify-between bg-gray-50 px-3 py-2 rounded-lg">
                        <span className="text-sm text-gray-700">{user?.name || userId}</span>
                        <button
                          onClick={() => handleUnassign(userId)}
                          className="text-red-600 hover:text-red-800 text-xs font-medium"
                        >
                          Quitar
                        </button>
                      </div>
                    )
                  })
                )}
              </div>

              <button
                onClick={() => { setShowAssignModal(false); setError('') }}
                className="w-full px-4 py-2 border border-gray-300 text-gray-700 rounded-lg text-sm hover:bg-gray-50"
              >
                Cerrar
              </button>
            </div>
          </div>
        )}
      </div>
    </Layout>
  )
}