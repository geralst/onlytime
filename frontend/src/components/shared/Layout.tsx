import { useAuth } from '../../context/AuthContext'
import { useNavigate, Link } from 'react-router-dom'

const navLinks: Record<string, { label: string; path: string }[]> = {
  ADMIN: [
    { label: 'Usuarios', path: '/admin/users' },
    { label: 'Clientes', path: '/admin/clients' }
  ],
  GERENTE: [
    { label: 'Dashboard', path: '/manager' },
    { label: 'Reportes', path: '/manager/reports' }
  ],
  SUPERVISOR: [
    { label: 'Dashboard', path: '/supervisor' },
    { label: 'Reportes', path: '/supervisor/reports' }
  ],
  STAFF: [
    { label: 'Mi Calendario', path: '/staff' }
  ]
}

const roleColors: Record<string, string> = {
  ADMIN: 'bg-purple-100 text-purple-800',
  GERENTE: 'bg-blue-100 text-blue-800',
  SUPERVISOR: 'bg-green-100 text-green-800',
  STAFF: 'bg-gray-100 text-gray-800'
}

export const Layout = ({ children }: { children: React.ReactNode }) => {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  const links = navLinks[user?.role || ''] || []

  return (
    <div className="flex h-screen bg-gray-50">
      {/* Sidebar */}
      <aside className="w-64 bg-primary-800 text-white flex flex-col">
        {/* Logo */}
        <div className="p-6 border-b border-primary-700">
          <h1 className="text-xl font-bold">⏱ OnlyTime</h1>
          <p className="text-primary-100 text-sm mt-1">Gestión de tiempo</p>
        </div>

        {/* Navegación */}
        <nav className="flex-1 p-4 space-y-1">
          {links.map((link) => (
            <Link
              key={link.path}
              to={link.path}
              className="block px-4 py-2.5 rounded-lg text-primary-100 hover:bg-primary-700 hover:text-white transition-colors"
            >
              {link.label}
            </Link>
          ))}
        </nav>

        {/* Usuario */}
        <div className="p-4 border-t border-primary-700">
          <div className="mb-3">
            <p className="text-white font-medium text-sm">{user?.name}</p>
            <p className="text-primary-300 text-xs">{user?.email}</p>
            <span className={`inline-block mt-1 px-2 py-0.5 rounded-full text-xs font-medium ${roleColors[user?.role || '']}`}>
              {user?.role}
            </span>
          </div>
          <button
            onClick={handleLogout}
            className="w-full px-4 py-2 bg-primary-700 hover:bg-red-600 text-white text-sm rounded-lg transition-colors"
          >
            Cerrar sesión
          </button>
        </div>
      </aside>

      {/* Contenido principal */}
      <main className="flex-1 overflow-auto">
        <div className="p-8">
          {children}
        </div>
      </main>
    </div>
  )
}