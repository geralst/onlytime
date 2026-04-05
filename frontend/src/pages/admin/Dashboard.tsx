import { Layout } from '../../components/shared/Layout'
import { Link } from 'react-router-dom'

export default function AdminDashboard() {
  return (
    <Layout>
      <div>
        <h1 className="text-2xl font-bold text-gray-900 mb-2">Panel de Administración</h1>
        <p className="text-gray-500 text-sm mb-8">Gestiona usuarios y clientes del sistema</p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Card Usuarios */}
          <Link to="/admin/users" className="group bg-white rounded-xl border border-gray-200 p-6 hover:border-primary-400 hover:shadow-md transition-all">
            <div className="text-3xl mb-3">👥</div>
            <h2 className="text-lg font-semibold text-gray-900 group-hover:text-primary-800">Usuarios</h2>
            <p className="text-gray-500 text-sm mt-1">Crea y gestiona los usuarios del sistema, asigna roles y supervisores</p>
            <span className="inline-block mt-4 text-sm text-primary-700 font-medium group-hover:underline">
              Ir a usuarios →
            </span>
          </Link>

          {/* Card Clientes */}
          <Link to="/admin/clients" className="group bg-white rounded-xl border border-gray-200 p-6 hover:border-primary-400 hover:shadow-md transition-all">
            <div className="text-3xl mb-3">🏢</div>
            <h2 className="text-lg font-semibold text-gray-900 group-hover:text-primary-800">Clientes</h2>
            <p className="text-gray-500 text-sm mt-1">Crea clientes y asígnalos a los empleados del equipo</p>
            <span className="inline-block mt-4 text-sm text-primary-700 font-medium group-hover:underline">
              Ir a clientes →
            </span>
          </Link>
        </div>
      </div>
    </Layout>
  )
}