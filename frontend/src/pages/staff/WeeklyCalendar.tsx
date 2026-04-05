import { useState, useEffect, useCallback } from "react";
import { Layout } from "../../components/shared/Layout";
import { api } from "../../lib/api";

interface Client {
  id: string;
  name: string;
}

interface TimeEntry {
  id: string;
  client_id: string;
  date: string;
  planned_hours: number;
  real_hours: number | null;
  clients?: { id: string; name: string };
}

interface DayTotal {
  planned: number;
  real: number;
}

const DAYS = [
  "Lunes",
  "Martes",
  "Miércoles",
  "Jueves",
  "Viernes",
  "Sábado",
  "Domingo",
];
const CLIENT_COLORS = [
  "bg-blue-50 border-blue-200",
  "bg-purple-50 border-purple-200",
  "bg-green-50 border-green-200",
  "bg-orange-50 border-orange-200",
  "bg-pink-50 border-pink-200",
  "bg-teal-50 border-teal-200",
  "bg-yellow-50 border-yellow-200",
  "bg-red-50 border-red-200",
];

export default function StaffCalendar() {
  const [currentMonday, setCurrentMonday] = useState<Date>(() => {
    const today = new Date();
    const day = today.getDay();
    const diff = day === 0 ? -6 : 1 - day;
    const monday = new Date(today);
    monday.setDate(today.getDate() + diff);
    monday.setHours(0, 0, 0, 0);
    return monday;
  });

  const [clients, setClients] = useState<Client[]>([]);
  const [entries, setEntries] = useState<TimeEntry[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [savingCell, setSavingCell] = useState<string | null>(null);
  const [error, setError] = useState<Record<string, string>>({});

  const weekDates = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(currentMonday);
    d.setDate(currentMonday.getDate() + i);
    return d;
  });

  const formatDate = (date: Date) => date.toISOString().split("T")[0];

  const isToday = (date: Date) => formatDate(date) === formatDate(new Date());
  const isPast = (date: Date) => date <= new Date();

  const fetchData = useCallback(async () => {
    setIsLoading(true);
    try {
      const [assignedData, weekData] = await Promise.all([
        api.get("/api/clients/assigned"),
        api.get(`/api/time-entries/week?date=${formatDate(currentMonday)}`),
      ]);

      const clientList = assignedData.map((a: any) => ({
        id: a.client_id,
        name: a.clients?.name || a.client_id,
      }));

      setClients(clientList);
      setEntries(weekData.entries || []);
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  }, [currentMonday]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const getEntry = (clientId: string, date: Date): TimeEntry | undefined => {
    return entries.find(
      (e) => e.client_id === clientId && e.date === formatDate(date),
    );
  };

  const getDayTotals = (date: Date): DayTotal => {
    const dayEntries = entries.filter((e) => e.date === formatDate(date));
    return {
      planned: dayEntries.reduce(
        (sum, e) => sum + Number(e.planned_hours || 0),
        0,
      ),
      real: dayEntries.reduce((sum, e) => sum + Number(e.real_hours || 0), 0),
    };
  };

  const getDayBarColor = (hours: number) => {
    if (hours >= 10) return "bg-red-500";
    if (hours >= 8) return "bg-yellow-500";
    return "bg-green-500";
  };

  const handlePlannedChange = async (
    clientId: string,
    date: Date,
    value: string,
  ) => {
    const cellKey = `planned_${clientId}_${formatDate(date)}`;
    const hours = parseFloat(value);

    if (value === "" || isNaN(hours)) return;

    if (hours < 0 || hours > 10) {
      setError((prev) => ({ ...prev, [cellKey]: "Entre 0 y 10" }));
      return;
    }

    const dayTotals = getDayTotals(date);
    const entry = getEntry(clientId, date);
    const currentPlanned = entry ? Number(entry.planned_hours || 0) : 0;
    const otherHours = dayTotals.planned - currentPlanned;

    if (otherHours + hours > 10) {
      setError((prev) => ({
        ...prev,
        [cellKey]: `Límite: quedan ${(10 - otherHours).toFixed(1)} hs`,
      }));
      return;
    }

    setError((prev) => ({ ...prev, [cellKey]: "" }));
    setSavingCell(cellKey);

    try {
      const savedEntry = await api.post("/api/time-entries", {
        client_id: clientId,
        date: formatDate(date),
        planned_hours: hours,
      });

      setEntries((prev) => {
        const exists = prev.find(
          (e) => e.client_id === clientId && e.date === formatDate(date),
        );
        if (exists) {
          return prev.map((e) =>
            e.client_id === clientId && e.date === formatDate(date)
              ? savedEntry
              : e,
          );
        }
        return [...prev, savedEntry];
      });
    } catch (err: any) {
      setError((prev) => ({ ...prev, [cellKey]: err.message }));
    } finally {
      setSavingCell(null);
    }
  };

  const handleRealChange = async (
    entryId: string,
    clientId: string,
    date: Date,
    value: string,
  ) => {
    const cellKey = `real_${clientId}_${formatDate(date)}`;
    const hours = parseFloat(value);

    if (value === "" || isNaN(hours)) return;

    if (hours < 0 || hours > 10) {
      setError((prev) => ({ ...prev, [cellKey]: "Entre 0 y 10" }));
      return;
    }

    setError((prev) => ({ ...prev, [cellKey]: "" }));
    setSavingCell(cellKey);

    try {
      const savedEntry = await api.put(`/api/time-entries/${entryId}`, {
        real_hours: hours,
      });

      setEntries((prev) =>
        prev.map((e) => (e.id === entryId ? savedEntry : e)),
      );
    } catch (err: any) {
      setError((prev) => ({ ...prev, [cellKey]: err.message }));
    } finally {
      setSavingCell(null);
    }
  };

  const prevWeek = () => {
    const d = new Date(currentMonday);
    d.setDate(d.getDate() - 7);
    setCurrentMonday(d);
  };

  const nextWeek = () => {
    const d = new Date(currentMonday);
    d.setDate(d.getDate() + 7);
    setCurrentMonday(d);
  };

  const goToToday = () => {
    const today = new Date();
    const day = today.getDay();
    const diff = day === 0 ? -6 : 1 - day;
    const monday = new Date(today);
    monday.setDate(today.getDate() + diff);
    monday.setHours(0, 0, 0, 0);
    setCurrentMonday(monday);
  };

  return (
    <Layout>
      <div>
        {/* Header */}
        <div className="flex justify-between items-center mb-6">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Mi calendario</h1>
            <p className="text-gray-500 text-sm mt-1">
              Semana del {formatDate(weekDates[0])} al{" "}
              {formatDate(weekDates[6])}
            </p>
          </div>
          <div className="flex gap-2">
            <button
              onClick={prevWeek}
              className="px-3 py-2 border border-gray-300 rounded-lg text-sm hover:bg-gray-50 transition-colors"
            >
              ← Anterior
            </button>
            <button
              onClick={goToToday}
              className="px-3 py-2 border border-primary-300 text-primary-700 rounded-lg text-sm hover:bg-primary-50 transition-colors"
            >
              Hoy
            </button>
            <button
              onClick={nextWeek}
              className="px-3 py-2 border border-gray-300 rounded-lg text-sm hover:bg-gray-50 transition-colors"
            >
              Siguiente →
            </button>
          </div>
        </div>

        {isLoading ? (
          <div className="flex justify-center py-12">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-800" />
          </div>
        ) : clients.length === 0 ? (
          <div className="bg-white rounded-xl border border-gray-200 p-12 text-center">
            <p className="text-gray-400 text-lg">
              No tienes clientes asignados
            </p>
            <p className="text-gray-400 text-sm mt-1">
              Contacta a tu administrador
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px]">
              {/* Encabezado días */}
              <thead>
                <tr>
                  <th className="w-40 px-4 py-3 text-left text-sm font-medium text-gray-500">
                    Cliente
                  </th>
                  {weekDates.map((date, i) => {
                    const totals = getDayTotals(date);
                    const pct = Math.min((totals.planned / 10) * 100, 100);
                    return (
                      <th
                        key={i}
                        className={`px-3 py-3 text-center min-w-[110px] ${isToday(date) ? "bg-primary-50 rounded-t-lg" : ""}`}
                      >
                        <div
                          className={`text-sm font-semibold ${isToday(date) ? "text-primary-800" : "text-gray-700"}`}
                        >
                          {DAYS[i]}
                        </div>
                        <div className="text-xs text-gray-400 mt-0.5">
                          {date.getDate()}/{date.getMonth() + 1}
                        </div>
                        {/* Barra de progreso */}
                        <div className="mt-2 mx-auto w-20">
                          <div className="bg-gray-200 rounded-full h-1.5">
                            <div
                              className={`h-1.5 rounded-full transition-all ${getDayBarColor(totals.planned)}`}
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                          <div
                            className={`text-xs mt-0.5 font-medium ${
                              totals.planned >= 10
                                ? "text-red-600"
                                : totals.planned >= 8
                                  ? "text-yellow-600"
                                  : "text-green-600"
                            }`}
                          >
                            {totals.planned.toFixed(1)} / 10 hs
                          </div>
                        </div>
                      </th>
                    );
                  })}
                </tr>
              </thead>

              <tbody>
                {clients.map((client, clientIdx) => (
                  <tr key={client.id} className="border-t border-gray-100">
                    {/* Nombre cliente */}
                    <td className="px-4 py-3">
                      <div
                        className={`px-3 py-2 rounded-lg border text-sm font-medium text-gray-700 ${CLIENT_COLORS[clientIdx % CLIENT_COLORS.length]}`}
                      >
                        {client.name}
                      </div>
                    </td>

                    {/* Celdas por día */}
                    {weekDates.map((date, dayIdx) => {
                      const entry = getEntry(client.id, date);
                      const plannedKey = `planned_${client.id}_${formatDate(date)}`;
                      const realKey = `real_${client.id}_${formatDate(date)}`;
                      const canEditReal = isPast(date) && !!entry;

                      return (
                        <td
                          key={dayIdx}
                          className={`px-2 py-2 ${isToday(date) ? "bg-primary-50" : ""}`}
                        >
                          <div className="space-y-1.5">
                            {/* Horas planificadas */}
                            <div>
                              <label className="text-xs text-gray-400 block mb-0.5">
                                Plan.
                              </label>
                              <div className="relative">
                                <input
                                  type="number"
                                  min="0"
                                  max="10"
                                  step="0.5"
                                  defaultValue={entry?.planned_hours ?? ""}
                                  placeholder="0"
                                  onBlur={(e) =>
                                    handlePlannedChange(
                                      client.id,
                                      date,
                                      e.target.value,
                                    )
                                  }
                                  onKeyDown={(e) => {
                                    if (e.key === "Enter") {
                                      handlePlannedChange(
                                        client.id,
                                        date,
                                        (e.target as HTMLInputElement).value,
                                      );
                                    }
                                  }}
                                  className={`w-full px-2 py-1.5 text-sm border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 ${
                                    error[plannedKey]
                                      ? "border-red-400 bg-red-50"
                                      : "border-gray-300"
                                  }`}
                                />
                                {savingCell === plannedKey && (
                                  <div className="absolute right-2 top-2">
                                    <div className="animate-spin h-3 w-3 border border-primary-500 border-t-transparent rounded-full" />
                                  </div>
                                )}
                              </div>
                              {error[plannedKey] && (
                                <p className="text-xs text-red-500 mt-0.5">
                                  {error[plannedKey]}
                                </p>
                              )}
                            </div>

                            {/* Horas reales */}
                            <div>
                              <label className="text-xs text-gray-400 block mb-0.5">
                                Real
                              </label>
                              <div className="relative">
                                <input
                                  type="number"
                                  min="0"
                                  max="10"
                                  step="0.5"
                                  defaultValue={entry?.real_hours ?? ""}
                                  placeholder="0"
                                  disabled={!canEditReal}
                                  onBlur={(e) =>
                                    entry &&
                                    handleRealChange(
                                      entry.id,
                                      client.id,
                                      date,
                                      e.target.value,
                                    )
                                  }
                                  onKeyDown={(e) => {
                                    if (e.key === "Enter") {
                                      entry &&
                                        handleRealChange(
                                          entry.id,
                                          client.id,
                                          date,
                                          (e.target as HTMLInputElement).value,
                                        );
                                    }
                                  }}
                                  className={`w-full px-2 py-1.5 text-sm border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 ${
                                    !canEditReal
                                      ? "bg-gray-100 text-gray-400 cursor-not-allowed border-gray-200"
                                      : error[realKey]
                                        ? "border-red-400 bg-red-50"
                                        : "border-gray-300"
                                  }`}
                                />
                                {savingCell === realKey && (
                                  <div className="absolute right-2 top-2">
                                    <div className="animate-spin h-3 w-3 border border-primary-500 border-t-transparent rounded-full" />
                                  </div>
                                )}
                              </div>
                              {error[realKey] && (
                                <p className="text-xs text-red-500 mt-0.5">
                                  {error[realKey]}
                                </p>
                              )}
                            </div>
                          </div>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Leyenda */}
        <div className="mt-6 flex gap-6 text-xs text-gray-500">
          <div className="flex items-center gap-1.5">
            <div className="w-3 h-3 rounded-full bg-green-500" />
            Menos de 8 hs
          </div>
          <div className="flex items-center gap-1.5">
            <div className="w-3 h-3 rounded-full bg-yellow-500" />
            Entre 8 y 10 hs
          </div>
          <div className="flex items-center gap-1.5">
            <div className="w-3 h-3 rounded-full bg-red-500" />
            Límite alcanzado
          </div>
          <div className="flex items-center gap-1.5">
            <div className="w-3 h-3 rounded-full bg-gray-300" />
            Campo deshabilitado
          </div>
        </div>
      </div>
    </Layout>
  );
}
