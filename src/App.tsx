/**
 * App
 *
 * Layout principal com navegacao lateral e roteamento entre Dashboard e
 * Configuracoes. Tambem exibe um indicador global de "no ar".
 */
import { NavLink, Route, Routes } from "react-router-dom";
import { DashboardPage, SettingsPage } from "@/pages";
import { useStatusContext } from "@/context";
import { StatusBadge } from "@/components";

function Sidebar() {
  const { isRunning } = useStatusContext();

  const linkClass = ({ isActive }: { isActive: boolean }) =>
    `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
      isActive ? "bg-accent text-white" : "text-slate-300 hover:bg-base-700"
    }`;

  return (
    <aside className="w-60 shrink-0 bg-base-800 border-r border-base-600/50 flex flex-col p-4 gap-6">
      <div className="flex items-center gap-3 px-1">
        <div className="h-9 w-9 rounded-lg bg-accent flex items-center justify-center font-bold text-white">
          LC
        </div>
        <div>
          <h1 className="text-sm font-bold leading-tight">Live Caption</h1>
          <p className="text-xs text-slate-500">Studio for vMix</p>
        </div>
      </div>

      <nav className="flex flex-col gap-1">
        <NavLink to="/" end className={linkClass}>
          Dashboard
        </NavLink>
        <NavLink to="/settings" className={linkClass}>
          Configuracoes
        </NavLink>
      </nav>

      <div className="mt-auto px-1">
        <StatusBadge
          tone={isRunning ? "ok" : "idle"}
          label={isRunning ? "No ar" : "Parado"}
          pulse={isRunning}
        />
      </div>
    </aside>
  );
}

export default function App() {
  return (
    <div className="flex h-screen w-screen overflow-hidden bg-base-900">
      <Sidebar />
      <main className="flex-1 overflow-hidden">
        <Routes>
          <Route path="/" element={<DashboardPage />} />
          <Route path="/settings" element={<SettingsPage />} />
        </Routes>
      </main>
    </div>
  );
}
