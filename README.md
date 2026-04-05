# ⏱ OnlyTime — Gestión de Tiempo para Contadores

Aplicación web para gestionar y registrar el tiempo que los empleados de una empresa contable dedican a sus clientes. Permite planificación anticipada, registro de horas reales, reportes y alertas por rol.

---

## 🏗️ Arquitectura
gestion-tiempo-contadores/
├── backend/    → Node.js + Express + Supabase
└── frontend/   → React + Vite + Tailwind CSS

---

## 👥 Roles del sistema

| Rol | Permisos |
|---|---|
| **Admin** | Crea y gestiona usuarios y clientes, asigna clientes a empleados |
| **Gerente** | Ve reportes de todo el equipo, exporta Excel y PDF |
| **Supervisor** | Ve reportes solo de su grupo de empleados |
| **Staff** | Registra sus propias horas planificadas y reales por cliente |

---

## 🛠️ Stack tecnológico

### Backend
- Node.js + Express
- TypeScript
- Supabase (PostgreSQL + Auth)
- Zod (validación)

### Frontend
- React + Vite
- TypeScript
- Tailwind CSS
- shadcn/ui

---

## ⚙️ Requisitos previos

- Node.js v18 o superior
- npm v9 o superior
- Cuenta en [Supabase](https://supabase.com) (gratuita)

---

## 🗄️ Configuración de Supabase

### 1. Crear proyecto
1. Entra a [supabase.com](https://supabase.com)
2. Crea un nuevo proyecto
3. Guarda la contraseña de la base de datos

### 2. Crear tablas
Ve a **SQL Editor** y ejecuta el siguiente script:
```sql
-- Perfiles de usuario
CREATE TABLE profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('ADMIN','GERENTE','SUPERVISOR','STAFF')),
  supervisor_id UUID REFERENCES profiles(id),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Clientes
CREATE TABLE clients (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  description TEXT,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Asignación de clientes a empleados
CREATE TABLE client_assignments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  client_id UUID REFERENCES clients(id) ON DELETE CASCADE,
  assigned_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, client_id)
);

-- Entradas de tiempo
CREATE TABLE time_entries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  client_id UUID REFERENCES clients(id) ON DELETE CASCADE,
  date DATE NOT NULL,
  planned_hours DECIMAL(4,2) NOT NULL DEFAULT 0,
  real_hours DECIMAL(4,2),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, client_id, date)
);
```

### 3. Crear el primer usuario Admin
1. Ve a **Authentication → Users → Add user**
2. Ingresa email y contraseña
3. Marca **Auto Confirm User**
4. Copia el UUID generado
5. Ve al **SQL Editor** y ejecuta:
```sql
INSERT INTO profiles (id, name, role)
VALUES ('TU_UUID_AQUI', 'Admin Principal', 'ADMIN');
```

---

## 🚀 Instalación

### 1. Clona el repositorio
```bash
git clone https://github.com/tu-usuario/gestion-tiempo-contadores.git
cd gestion-tiempo-contadores
```

### 2. Configura el Backend
```bash
cd backend
npm install
```

Crea el archivo `.env` en la carpeta `backend/`:
```env
PORT=3000
SUPABASE_URL=tu_project_url
SUPABASE_SERVICE_ROLE_KEY=tu_service_role_key
FRONTEND_URL=http://localhost:5173
```

> 🔑 Encuentra estas credenciales en Supabase → **Settings → API**
> - `SUPABASE_URL` → Project URL
> - `SUPABASE_SERVICE_ROLE_KEY` → service_role key (empieza con `eyJ...`)

Inicia el servidor:
```bash
npm run dev
```

El backend estará disponible en `http://localhost:3000`

### 3. Configura el Frontend
```bash
cd ../frontend
npm install
```

Crea el archivo `.env` en la carpeta `frontend/`:
```env
VITE_API_URL=http://localhost:3000
VITE_SUPABASE_URL=tu_project_url
VITE_SUPABASE_ANON_KEY=tu_anon_public_key
```

> 🔑 Encuentra estas credenciales en Supabase → **Settings → API**
> - `VITE_SUPABASE_URL` → Project URL
> - `VITE_SUPABASE_ANON_KEY` → anon public key

Inicia la aplicación:
```bash
npm run dev
```

La aplicación estará disponible en `http://localhost:5173`
---

## 📊 Funcionalidades principales

### Staff — Calendario semanal
- Vista semanal con clientes asignados
- Registro de horas planificadas y reales por cliente por día
- Límite de 10 horas diarias con validación en tiempo real
- Guardado automático al salir de cada celda

### Gerente y Supervisor — Dashboard
- Resumen de horas planificadas y reales de la semana
- Alertas rojas: empleados con más de 10 horas
- Alertas amarillas: empleados sin horas registradas
- Tabla de estado del equipo

### Gerente y Supervisor — Reportes
- Filtro por rango de fechas
- Reporte por empleado
- Reporte por cliente
- Comparación planificado vs real con % de cumplimiento
- Exportación a Excel y PDF

---

## 🔐 Variables de entorno

### Backend `.env`

| Variable | Descripción |
|---|---|
| `PORT` | Puerto del servidor (default: 3000) |
| `SUPABASE_URL` | URL del proyecto Supabase |
| `SUPABASE_SERVICE_ROLE_KEY` | Service role key de Supabase |
| `FRONTEND_URL` | URL del frontend para CORS |

### Frontend `.env`

| Variable | Descripción |
|---|---|
| `VITE_API_URL` | URL del backend |
| `VITE_SUPABASE_URL` | URL del proyecto Supabase |
| `VITE_SUPABASE_ANON_KEY` | Anon public key de Supabase |

---

## 📝 Licencia
CC BY 4.0 — Puedes usar y modificar este proyecto siempre 
que des crédito al autor original.
Desarrollado por Esteban Geraldo © 2026
