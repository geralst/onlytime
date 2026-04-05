import { Router, Response } from "express";
import { authenticate, AuthRequest } from "../middlewares/auth";
import { requireRole } from "../middlewares/requireRole";
import { supabase } from "../config/supa";

const router = Router();

// Helper para obtener IDs del equipo según rol
const getTeamIds = async (user: AuthRequest["user"]): Promise<string[]> => {
  if (user!.role === "GERENTE") {
    const { data } = await supabase
      .from("profiles")
      .select("id")
      .eq("role", "STAFF");
    return (data || []).map((p) => p.id);
  }

  if (user!.role === "SUPERVISOR") {
    const { data } = await supabase
      .from("profiles")
      .select("id")
      .eq("supervisor_id", user!.id);
    return (data || []).map((p) => p.id);
  }

  return [];
};

// GET /api/reports/by-employee?from=&to=
router.get(
  "/by-employee",
  authenticate,
  requireRole("GERENTE", "SUPERVISOR"),
  async (req: AuthRequest, res: Response) => {
    const { from, to } = req.query;

    if (!from || !to) {
      res
        .status(400)
        .json({ error: "Los parámetros from y to son requeridos" });
      return;
    }

    const teamIds = await getTeamIds(req.user);

    if (teamIds.length === 0) {
      res.json([]);
      return;
    }

    // Traer TODOS los empleados del equipo
    const { data: profiles, error: profilesError } = await supabase
      .from("profiles")
      .select("id, name")
      .in("id", teamIds);

    if (profilesError) {
      res.status(500).json({ error: "Error al obtener empleados" });
      return;
    }

    // Traer entradas en el rango
    const { data: entries, error } = await supabase
      .from("time_entries")
      .select("*, profiles(id, name)")
      .in("user_id", teamIds)
      .gte("date", String(from))
      .lte("date", String(to));

    if (error) {
      res.status(500).json({ error: "Error al obtener reporte por empleado" });
      return;
    }

    // Inicializar todos los empleados con 0 horas
    const grouped: Record<string, any> = {};

    for (const profile of profiles || []) {
      grouped[profile.id] = {
        user_id: profile.id,
        name: profile.name,
        total_planned: 0,
        total_real: 0,
        entries: [],
      };
    }

    // Sumar horas de los que sí tienen entradas
    for (const entry of entries || []) {
      const userId = entry.user_id;
      if (grouped[userId]) {
        grouped[userId].total_planned += Number(entry.planned_hours || 0);
        grouped[userId].total_real += Number(entry.real_hours || 0);
        grouped[userId].entries.push(entry);
      }
    }

    res.json(Object.values(grouped));
  },
);

// GET /api/reports/by-client?from=&to=
router.get(
  "/by-client",
  authenticate,
  requireRole("GERENTE", "SUPERVISOR"),
  async (req: AuthRequest, res: Response) => {
    const { from, to } = req.query;

    if (!from || !to) {
      res
        .status(400)
        .json({ error: "Los parámetros from y to son requeridos" });
      return;
    }

    const teamIds = await getTeamIds(req.user);

    if (teamIds.length === 0) {
      res.json([]);
      return;
    }

    const { data, error } = await supabase
      .from("time_entries")
      .select("*, clients(id, name)")
      .in("user_id", teamIds)
      .gte("date", String(from))
      .lte("date", String(to));

    if (error) {
      res.status(500).json({ error: "Error al obtener reporte por cliente" });
      return;
    }

    // Agrupar por cliente
    const grouped: Record<string, any> = {};

    for (const entry of data || []) {
      const clientId = entry.client_id;
      if (!grouped[clientId]) {
        grouped[clientId] = {
          client_id: clientId,
          name: (entry.clients as any)?.name,
          total_planned: 0,
          total_real: 0,
        };
      }
      grouped[clientId].total_planned += Number(entry.planned_hours || 0);
      grouped[clientId].total_real += Number(entry.real_hours || 0);
    }

    res.json(Object.values(grouped));
  },
);

// GET /api/reports/comparison?from=&to=
router.get(
  "/comparison",
  authenticate,
  requireRole("GERENTE", "SUPERVISOR"),
  async (req: AuthRequest, res: Response) => {
    const { from, to } = req.query;

    if (!from || !to) {
      res
        .status(400)
        .json({ error: "Los parámetros from y to son requeridos" });
      return;
    }

    const teamIds = await getTeamIds(req.user);

    if (teamIds.length === 0) {
      res.json([]);
      return;
    }

    // Traer TODOS los empleados del equipo
    const { data: profiles, error: profilesError } = await supabase
      .from("profiles")
      .select("id, name")
      .in("id", teamIds);

    if (profilesError) {
      res.status(500).json({ error: "Error al obtener empleados" });
      return;
    }

    const { data, error } = await supabase
      .from("time_entries")
      .select("*, profiles(id, name)")
      .in("user_id", teamIds)
      .gte("date", String(from))
      .lte("date", String(to));

    if (error) {
      res.status(500).json({ error: "Error al obtener comparación" });
      return;
    }

    // Inicializar todos los empleados con 0
    const grouped: Record<string, any> = {};

    for (const profile of profiles || []) {
      grouped[profile.id] = {
        user_id: profile.id,
        name: profile.name,
        total_planned: 0,
        total_real: 0,
        difference: 0,
        percentage: 0,
      };
    }

    // Sumar horas
    for (const entry of data || []) {
      const userId = entry.user_id;
      if (grouped[userId]) {
        grouped[userId].total_planned += Number(entry.planned_hours || 0);
        grouped[userId].total_real += Number(entry.real_hours || 0);
      }
    }

    // Calcular diferencia y porcentaje
    for (const key of Object.keys(grouped)) {
      const emp = grouped[key];
      emp.difference = emp.total_real - emp.total_planned;
      emp.percentage =
        emp.total_planned > 0
          ? Math.round((emp.total_real / emp.total_planned) * 100)
          : 0;
    }

    res.json(Object.values(grouped));
  },
);

// GET /api/reports/alerts
router.get(
  "/alerts",
  authenticate,
  requireRole("GERENTE", "SUPERVISOR"),
  async (req: AuthRequest, res: Response) => {
    const teamIds = await getTeamIds(req.user);

    if (teamIds.length === 0) {
      res.json([]);
      return;
    }

    // Traer todos los empleados del equipo
    const { data: profiles } = await supabase
      .from("profiles")
      .select("id, name")
      .in("id", teamIds);

    // Traer entradas de la semana actual
    const today = new Date();
    const day = today.getDay();
    const diff = day === 0 ? -6 : 1 - day;
    const monday = new Date(today);
    monday.setDate(today.getDate() + diff);
    const sunday = new Date(monday);
    sunday.setDate(monday.getDate() + 6);
    const from = monday.toISOString().split("T")[0];
    const to = sunday.toISOString().split("T")[0];

    const { data, error } = await supabase
      .from("time_entries")
      .select("*, profiles(id, name)")
      .in("user_id", teamIds)
      .gte("date", from)
      .lte("date", to);

    if (error) {
      res.status(500).json({ error: "Error al obtener alertas" });
      return;
    }

    // Agrupar por empleado (semana completa)
    const grouped: Record<string, any> = {};

    // Inicializar todos los empleados
    for (const profile of profiles || []) {
      grouped[profile.id] = {
        user_id: profile.id,
        name: profile.name,
        total_planned: 0,
        total_real: 0,
      };
    }

    // Sumar horas por empleado en la semana
    for (const entry of data || []) {
      const userId = entry.user_id;
      if (grouped[userId]) {
        grouped[userId].total_planned += Number(entry.planned_hours || 0);
        grouped[userId].total_real += Number(entry.real_hours || 0);
      }
    }

    const alerts: any[] = [];
    for (const key of Object.keys(grouped)) {
      const emp = grouped[key];

      // Alerta roja: excedió 10 horas reales O planificadas
      if (emp.total_real > 10 || emp.total_planned > 10) {
        alerts.push({
          type: "red",
          message: `${emp.name} excedió las 10 horas esta semana (${emp.total_real} hs reales / ${emp.total_planned} hs planificadas)`,
          ...emp,
        });
      }
      // Alerta amarilla: no ha registrado nada O tiene planificadas pero 0 reales
      else if (emp.total_real === 0) {
        alerts.push({
          type: "yellow",
          message:
            emp.total_planned === 0
              ? `${emp.name} no ha registrado ninguna hora esta semana`
              : `${emp.name} no ha registrado horas reales esta semana`,
          ...emp,
        });
      }
    }

    res.json(alerts);
  },
);

export default router;
