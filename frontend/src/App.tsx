import { useState, useEffect } from "react";
import { ActivityFeed } from "./components/ActivityFeed";
import { ArchitectureModal } from "./components/ArchitectureModal";
import { DashboardHeader } from "./components/DashboardHeader";
import { DigitalTwinStateCard } from "./components/DigitalTwinStateCard";
import { KpiGrid } from "./components/KpiGrid";
import { PatientEventPanel } from "./components/PatientEventPanel";
import { SimulationPanel } from "./components/SimulationPanel";
import { TrendChart } from "./components/TrendChart";
import { useMedicalApi } from "./hooks/useMedicalApi";
import { api } from "./services/api";
import { Shield, User as UserIcon, LogOut, Key, CheckCircle, AlertTriangle, Users, PlusCircle } from "lucide-react";

interface UserSession {
  token: string;
  role: "patient" | "doctor" | "admin";
  username: string;
  patientId: string | null;
  assignedPatientIds: string[];
}

export default function App() {
  const [currentUser, setCurrentUser] = useState<UserSession | null>(null);
  const [selectedPatientId, setSelectedPatientId] = useState<string | null>(null);
  
  // Login form state
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [loginRole, setLoginRole] = useState<"patient" | "doctor" | "admin">("patient");
  const [isRegistering, setIsRegistering] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authSuccess, setAuthSuccess] = useState<string | null>(null);

  // Admin state
  const [systemHealth, setSystemHealth] = useState<{
    status: string;
    components: { database: string; redis: string; rabbitmq: string };
  } | null>(null);
  const [adminDoctorId, setAdminDoctorId] = useState("");
  const [adminPatientId, setAdminPatientId] = useState("");
  const [assignError, setAssignError] = useState<string | null>(null);
  const [assignSuccess, setAssignSuccess] = useState<string | null>(null);

  // Initialize session
  useEffect(() => {
    const storedToken = localStorage.getItem("token");
    const storedRole = localStorage.getItem("role") as UserSession["role"] | null;
    const storedUsername = localStorage.getItem("username");
    const storedPatientId = localStorage.getItem("patient_id");
    const storedAssigned = localStorage.getItem("assigned_patient_ids");

    if (storedToken && storedRole && storedUsername) {
      const session: UserSession = {
        token: storedToken,
        role: storedRole,
        username: storedUsername,
        patientId: storedPatientId,
        assignedPatientIds: storedAssigned ? JSON.parse(storedAssigned) : [],
      };
      setCurrentUser(session);
      if (storedRole === "patient" && storedPatientId) {
        setSelectedPatientId(storedPatientId);
      }
    }
  }, []);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    try {
      const res = await api.login({ username, password });
      saveSession({
        token: res.access_token,
        role: res.role as UserSession["role"],
        username: res.username,
        patientId: res.patient_id,
        assignedPatientIds: res.assigned_patient_ids,
      });
    } catch (err: any) {
      setAuthError(err.message ?? "Authentication failed");
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthSuccess(null);
    try {
      await api.register({ username, password, role: loginRole });
      setAuthSuccess("Registration successful! You can now log in.");
      setIsRegistering(false);
      setPassword("");
    } catch (err: any) {
      setAuthError(err.message ?? "Registration failed");
    }
  };

  const handleDemoLogin = async (demoUser: string) => {
    setAuthError(null);
    try {
      const res = await api.demoLogin({ username: demoUser });
      saveSession({
        token: res.access_token,
        role: res.role as UserSession["role"],
        username: res.username,
        patientId: res.patient_id,
        assignedPatientIds: res.assigned_patient_ids,
      });
    } catch (err: any) {
      setAuthError(err.message ?? "Demo login failed");
    }
  };

  const saveSession = (session: UserSession) => {
    localStorage.setItem("token", session.token);
    localStorage.setItem("role", session.role);
    localStorage.setItem("username", session.username);
    if (session.patientId) localStorage.setItem("patient_id", session.patientId);
    localStorage.setItem("assigned_patient_ids", JSON.stringify(session.assignedPatientIds));

    setCurrentUser(session);
    if (session.role === "patient" && session.patientId) {
      setSelectedPatientId(session.patientId);
    } else {
      setSelectedPatientId(null);
    }
  };

  const handleLogout = () => {
    localStorage.clear();
    setCurrentUser(null);
    setSelectedPatientId(null);
    setSystemHealth(null);
    setUsername("");
    setPassword("");
    setAuthError(null);
    setAuthSuccess(null);
  };

  // Fetch admin readiness status
  useEffect(() => {
    if (currentUser?.role === "admin") {
      const fetchHealth = async () => {
        try {
          const res = await api.getReadyStatus();
          setSystemHealth(res);
        } catch {
          setSystemHealth({
            status: "unready",
            components: { database: "unhealthy", redis: "unhealthy", rabbitmq: "unhealthy" },
          });
        }
      };
      void fetchHealth();
      const interval = setInterval(fetchHealth, 10000);
      return () => clearInterval(interval);
    }
  }, [currentUser]);

  const handleAssignPatient = async (e: React.FormEvent) => {
    e.preventDefault();
    setAssignError(null);
    setAssignSuccess(null);
    try {
      await api.assignPatient({
        doctor_id: adminDoctorId,
        patient_id: adminPatientId,
      });
      setAssignSuccess("Patient assigned to doctor successfully!");
      setAdminDoctorId("");
      setAdminPatientId("");
    } catch (err: any) {
      setAssignError(err.message ?? "Failed to assign patient");
    }
  };

  // Render subviews
  if (!currentUser) {
    return (
      <main className="min-h-screen grid place-items-center bg-midnight text-slate-100 relative px-4 py-8">
        <div className="pointer-events-none fixed inset-0 bg-[radial-gradient(circle_at_20%_15%,rgba(8,145,178,0.22),transparent_32%),radial-gradient(circle_at_80%_0%,rgba(59,130,246,0.18),transparent_30%),linear-gradient(135deg,rgba(2,6,23,0.94),rgba(8,25,46,0.96))]" />
        <div className="pointer-events-none fixed inset-0 bg-[linear-gradient(rgba(148,163,184,0.04)_1px,transparent_1px),linear-gradient(90deg,rgba(148,163,184,0.04)_1px,transparent_1px)] bg-[size:48px_48px]" />

        <div className="relative w-full max-w-md glass-panel rounded-2xl border border-cyan-500/10 bg-slate-900/60 p-8 shadow-2xl backdrop-blur-md">
          <div className="text-center mb-8">
            <h1 className="text-3xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-blue-500 tracking-tight">
              Aegis Digital Twin
            </h1>
            <p className="mt-2 text-sm text-slate-400">Medical Twin simulation and auditing platform</p>
          </div>

          {authError && (
            <div className="mb-4 rounded-lg bg-rose-500/15 border border-rose-500/30 p-3 text-xs text-rose-300">
              {authError}
            </div>
          )}
          {authSuccess && (
            <div className="mb-4 rounded-lg bg-emerald-500/15 border border-emerald-500/30 p-3 text-xs text-emerald-300">
              {authSuccess}
            </div>
          )}

          <form onSubmit={isRegistering ? handleRegister : handleLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">Username</label>
              <input
                type="text"
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="w-full rounded-lg border border-slate-700 bg-slate-950/50 px-4 py-2.5 text-slate-100 placeholder-slate-500 outline-none focus:border-cyan-500"
                placeholder="Enter username"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">Password</label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-lg border border-slate-700 bg-slate-950/50 px-4 py-2.5 text-slate-100 placeholder-slate-500 outline-none focus:border-cyan-500"
                placeholder="Enter password"
              />
            </div>

            {isRegistering && (
              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">Role</label>
                <select
                  value={loginRole}
                  onChange={(e) => setLoginRole(e.target.value as any)}
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-4 py-2.5 text-slate-100 outline-none focus:border-cyan-500"
                >
                  <option value="patient">Patient</option>
                  <option value="doctor">Doctor / Clinician</option>
                  <option value="admin">Administrator</option>
                </select>
              </div>
            )}

            <button
              type="submit"
              className="w-full rounded-lg bg-gradient-to-r from-cyan-500 to-blue-600 py-3 font-semibold text-white shadow-lg hover:from-cyan-400 hover:to-blue-500 transition duration-150"
            >
              {isRegistering ? "Register Account" : "Log In"}
            </button>
          </form>

          <div className="mt-4 text-center">
            <button
              onClick={() => setIsRegistering(!isRegistering)}
              className="text-xs text-cyan-400 hover:underline"
            >
              {isRegistering ? "Back to Login" : "Create a new patient or doctor account"}
            </button>
          </div>

          <div className="mt-8 border-t border-slate-800 pt-6">
            <div className="text-center mb-4">
              <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Demo Access</span>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => handleDemoLogin("patient1")}
                className="rounded-lg border border-cyan-500/20 bg-cyan-950/20 px-3 py-2 text-xs font-medium text-cyan-300 hover:bg-cyan-950/40"
              >
                Patient 1 (Default)
              </button>
              <button
                onClick={() => handleDemoLogin("patient2")}
                className="rounded-lg border border-blue-500/20 bg-blue-950/20 px-3 py-2 text-xs font-medium text-blue-300 hover:bg-blue-950/40"
              >
                Patient 2
              </button>
              <button
                onClick={() => handleDemoLogin("doctor")}
                className="rounded-lg border border-purple-500/20 bg-purple-950/20 px-3 py-2 text-xs font-medium text-purple-300 hover:bg-purple-950/40"
              >
                Doctor Profile
              </button>
              <button
                onClick={() => handleDemoLogin("admin")}
                className="rounded-lg border border-rose-500/20 bg-rose-950/20 px-3 py-2 text-xs font-medium text-rose-300 hover:bg-rose-950/40"
              >
                Administrator
              </button>
            </div>
          </div>
        </div>
      </main>
    );
  }

  // If user is Admin and no patient dashboard is selected
  if (currentUser.role === "admin" && !selectedPatientId) {
    return (
      <main className="min-h-screen bg-midnight text-slate-100 relative">
        <div className="pointer-events-none fixed inset-0 bg-[radial-gradient(circle_at_20%_15%,rgba(8,145,178,0.22),transparent_32%),radial-gradient(circle_at_80%_0%,rgba(59,130,246,0.18),transparent_30%),linear-gradient(135deg,rgba(2,6,23,0.94),rgba(8,25,46,0.96))]" />
        <div className="relative mx-auto flex w-full max-w-5xl flex-col gap-6 px-4 py-8 sm:px-6 lg:px-8">
          <header className="flex justify-between items-center glass-panel p-4 rounded-xl border border-cyan-500/10">
            <div>
              <div className="flex items-center gap-2">
                <Shield className="h-5 w-5 text-rose-400" />
                <h1 className="text-xl font-bold">Admin Console</h1>
              </div>
              <p className="text-xs text-slate-400">Logged in as {currentUser.username}</p>
            </div>
            <button onClick={handleLogout} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-700 bg-slate-800/40 hover:bg-slate-800 text-xs text-slate-300">
              <LogOut className="h-3.5 w-3.5" /> Log Out
            </button>
          </header>

          <div className="grid md:grid-cols-3 gap-6">
            {/* System Status Dashboard */}
            <div className="md:col-span-2 glass-panel rounded-xl p-6 border border-white/8 space-y-4">
              <h2 className="text-base font-semibold">Service Health & Readiness</h2>
              <p className="text-xs text-slate-400">Real-time status validates connection endpoints of components.</p>
              
              <div className="grid gap-3 mt-4">
                {systemHealth ? (
                  <>
                    <div className="flex items-center justify-between p-3 rounded-lg border border-white/5 bg-slate-950/20">
                      <span className="text-sm font-medium">PostgreSQL Database</span>
                      <span className={`inline-flex items-center gap-1 text-xs px-2.5 py-0.5 rounded-full font-semibold ${systemHealth.components.database === "healthy" ? "bg-emerald-500/15 text-emerald-400" : "bg-rose-500/15 text-rose-400"}`}>
                        {systemHealth.components.database === "healthy" ? <CheckCircle className="h-3 w-3" /> : <AlertTriangle className="h-3 w-3" />}
                        {systemHealth.components.database === "healthy" ? "ONLINE" : "OFFLINE"}
                      </span>
                    </div>
                    <div className="flex items-center justify-between p-3 rounded-lg border border-white/5 bg-slate-950/20">
                      <span className="text-sm font-medium">Redis Cache</span>
                      <span className={`inline-flex items-center gap-1 text-xs px-2.5 py-0.5 rounded-full font-semibold ${systemHealth.components.redis === "healthy" ? "bg-emerald-500/15 text-emerald-400" : "bg-rose-500/15 text-rose-400"}`}>
                        {systemHealth.components.redis === "healthy" ? <CheckCircle className="h-3 w-3" /> : <AlertTriangle className="h-3 w-3" />}
                        {systemHealth.components.redis === "healthy" ? "ONLINE" : "OFFLINE"}
                      </span>
                    </div>
                    <div className="flex items-center justify-between p-3 rounded-lg border border-white/5 bg-slate-950/20">
                      <span className="text-sm font-medium">RabbitMQ Message Broker</span>
                      <span className={`inline-flex items-center gap-1 text-xs px-2.5 py-0.5 rounded-full font-semibold ${systemHealth.components.rabbitmq === "healthy" ? "bg-emerald-500/15 text-emerald-400" : "bg-rose-500/15 text-rose-400"}`}>
                        {systemHealth.components.rabbitmq === "healthy" ? <CheckCircle className="h-3 w-3" /> : <AlertTriangle className="h-3 w-3" />}
                        {systemHealth.components.rabbitmq === "healthy" ? "ONLINE" : "OFFLINE"}
                      </span>
                    </div>
                  </>
                ) : (
                  <div className="text-sm text-slate-400">Loading system status check...</div>
                )}
              </div>

              <div className="pt-6 border-t border-slate-800">
                <h3 className="text-sm font-semibold mb-2">Simulate Patient Twin Inspection</h3>
                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={() => setSelectedPatientId("00000000-0000-0000-0000-000000000001")}
                    className="px-4 py-2 rounded-lg bg-cyan-950/40 border border-cyan-500/30 text-xs font-semibold text-cyan-300 hover:bg-cyan-950/60"
                  >
                    Inspect Patient 1 Twin
                  </button>
                  <button
                    onClick={() => setSelectedPatientId("00000000-0000-0000-0000-000000000002")}
                    className="px-4 py-2 rounded-lg bg-blue-950/40 border border-blue-500/30 text-xs font-semibold text-blue-300 hover:bg-blue-950/60"
                  >
                    Inspect Patient 2 Twin
                  </button>
                </div>
              </div>
            </div>

            {/* Doctor-Patient Assignment Panel */}
            <div className="glass-panel rounded-xl p-6 border border-white/8 space-y-4">
              <div className="flex items-center gap-1.5">
                <Users className="h-4.5 w-4.5 text-cyan-400" />
                <h2 className="text-base font-semibold">Doctor-Patient Assignment</h2>
              </div>
              <p className="text-xs text-slate-400">Create database linkage between doctor accounts and patients.</p>

              {assignError && (
                <div className="rounded-lg bg-rose-500/15 border border-rose-500/30 p-2.5 text-xs text-rose-300">
                  {assignError}
                </div>
              )}
              {assignSuccess && (
                <div className="rounded-lg bg-emerald-500/15 border border-emerald-500/30 p-2.5 text-xs text-emerald-300">
                  {assignSuccess}
                </div>
              )}

              <form onSubmit={handleAssignPatient} className="space-y-3 pt-2">
                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1">Doctor ID</label>
                  <input
                    type="text"
                    required
                    value={adminDoctorId}
                    onChange={(e) => setAdminDoctorId(e.target.value)}
                    className="w-full rounded-lg border border-slate-700 bg-slate-950/50 px-3 py-2 text-xs text-slate-100 placeholder-slate-600 outline-none focus:border-cyan-500"
                    placeholder="e.g. 00000000-0000-0000-0000-000000000003"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1">Patient ID</label>
                  <input
                    type="text"
                    required
                    value={adminPatientId}
                    onChange={(e) => setAdminPatientId(e.target.value)}
                    className="w-full rounded-lg border border-slate-700 bg-slate-950/50 px-3 py-2 text-xs text-slate-100 placeholder-slate-600 outline-none focus:border-cyan-500"
                    placeholder="e.g. 00000000-0000-0000-0000-000000000001"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full flex items-center justify-center gap-1.5 rounded-lg bg-cyan-600 hover:bg-cyan-500 py-2.5 text-xs font-semibold text-white"
                >
                  <PlusCircle className="h-4 w-4" /> Link Assignment
                </button>
              </form>

              <div className="pt-4 border-t border-slate-800 text-[10px] text-slate-500 space-y-1">
                <span className="font-semibold text-slate-400">Reference Identifiers:</span>
                <p>Default Doctor ID: <br/><code>00000000-0000-0000-0000-000000000003</code></p>
                <p>Default Patient 1: <br/><code>00000000-0000-0000-0000-000000000001</code></p>
                <p>Default Patient 2: <br/><code>00000000-0000-0000-0000-000000000002</code></p>
              </div>
            </div>
          </div>
        </div>
      </main>
    );
  }

  // If user is Doctor and no patient dashboard is selected
  if (currentUser.role === "doctor" && !selectedPatientId) {
    return (
      <main className="min-h-screen bg-midnight text-slate-100 relative">
        <div className="pointer-events-none fixed inset-0 bg-[radial-gradient(circle_at_20%_15%,rgba(8,145,178,0.22),transparent_32%),radial-gradient(circle_at_80%_0%,rgba(59,130,246,0.18),transparent_30%),linear-gradient(135deg,rgba(2,6,23,0.94),rgba(8,25,46,0.96))]" />
        <div className="relative mx-auto flex w-full max-w-4xl flex-col gap-6 px-4 py-8 sm:px-6 lg:px-8">
          <header className="flex justify-between items-center glass-panel p-4 rounded-xl border border-cyan-500/10">
            <div>
              <div className="flex items-center gap-2">
                <Key className="h-5 w-5 text-purple-400" />
                <h1 className="text-xl font-bold">Clinician Portal</h1>
              </div>
              <p className="text-xs text-slate-400">Dr. {currentUser.username} - Medical Digital Twin Dashboard</p>
            </div>
            <button onClick={handleLogout} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-700 bg-slate-800/40 hover:bg-slate-800 text-xs text-slate-300">
              <LogOut className="h-3.5 w-3.5" /> Log Out
            </button>
          </header>

          <div className="glass-panel rounded-xl p-6 border border-white/8 space-y-4">
            <div>
              <h2 className="text-base font-semibold">Assigned Patient Twins</h2>
              <p className="text-xs text-slate-400">Select an assigned patient below to view their simulated medical digital twin.</p>
            </div>

            <div className="grid gap-3 mt-4">
              {currentUser.assignedPatientIds.length > 0 ? (
                currentUser.assignedPatientIds.map((patientId, idx) => (
                  <div
                    key={patientId}
                    className="flex items-center justify-between p-4 rounded-lg border border-purple-500/10 bg-purple-950/5 hover:bg-purple-950/15 cursor-pointer transition"
                    onClick={() => setSelectedPatientId(patientId)}
                  >
                    <div>
                      <div className="font-semibold text-slate-200">Patient {idx + 1}</div>
                      <div className="text-[10px] text-slate-500 font-mono mt-0.5">{patientId}</div>
                    </div>
                    <button className="px-3.5 py-1.5 rounded-lg bg-purple-600 hover:bg-purple-500 text-xs font-semibold text-white shadow-md">
                      Inspect Twin State
                    </button>
                  </div>
                ))
              ) : (
                <div className="p-4 rounded-lg border border-white/5 bg-slate-950/20 text-sm text-slate-400 text-center">
                  No patients are currently assigned to you. Ask the Administrator to map patient ID linkages.
                </div>
              )}
            </div>
          </div>
        </div>
      </main>
    );
  }

  // Digital Twin Dashboard (loaded for Patient, or Doctor/Admin when a patient is selected)
  return <DashboardView patientId={selectedPatientId} user={currentUser} onBack={() => setSelectedPatientId(null)} onLogout={handleLogout} />;
}

// Separate Patient Dashboard Component to leverage the api hook
interface DashboardViewProps {
  patientId: string | null;
  user: UserSession;
  onBack: () => void;
  onLogout: () => void;
}

function DashboardView({ patientId, user, onBack, onLogout }: DashboardViewProps) {
  const [isArchitectureOpen, setIsArchitectureOpen] = useState(false);
  const twinApi = useMedicalApi(patientId);

  return (
    <main className="min-h-screen overflow-hidden bg-midnight text-slate-100 relative">
      <div className="pointer-events-none fixed inset-0 bg-[radial-gradient(circle_at_20%_15%,rgba(8,145,178,0.22),transparent_32%),radial-gradient(circle_at_80%_0%,rgba(59,130,246,0.18),transparent_30%),linear-gradient(135deg,rgba(2,6,23,0.94),rgba(8,25,46,0.96))]" />
      <div className="pointer-events-none fixed inset-0 bg-[linear-gradient(rgba(148,163,184,0.04)_1px,transparent_1px),linear-gradient(90deg,rgba(148,163,184,0.04)_1px,transparent_1px)] bg-[size:48px_48px]" />

      <div className="relative mx-auto flex w-full max-w-7xl flex-col gap-6 px-4 py-5 sm:px-6 lg:px-8">
        
        {/* Customized Header */}
        <header className="glass-panel animate-slide-down flex flex-col justify-between gap-4 p-4 sm:flex-row sm:items-center sm:p-5 rounded-lg border border-cyan-500/10">
          <div className="flex items-center gap-3">
            <div className="grid h-10 w-10 place-items-center rounded-lg border border-cyan-400/20 bg-slate-950/65 shadow-[0_0_15px_rgba(34,211,238,0.1)]">
              <UserIcon className="h-5 w-5 text-cyan-400" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl font-bold tracking-tight text-white">Patient Twin Monitoring</h1>
                <span className="text-[10px] uppercase font-semibold tracking-wider text-cyan-400 bg-cyan-500/10 px-2 py-0.5 rounded">
                  {user.role}
                </span>
              </div>
              <p className="text-xs text-slate-400">Inspecting Patient ID: <span className="font-mono text-cyan-100">{patientId}</span></p>
            </div>
          </div>
          
          <div className="flex items-center gap-2">
            <button
              onClick={() => setIsArchitectureOpen(true)}
              className="px-3 py-1.5 rounded-lg border border-slate-700 bg-slate-800/40 hover:bg-slate-800 text-xs text-slate-300"
            >
              Show System Graph
            </button>

            {user.role !== "patient" && (
              <button
                onClick={onBack}
                className="px-3 py-1.5 rounded-lg border border-slate-700 bg-slate-800/40 hover:bg-slate-800 text-xs text-slate-300"
              >
                Back to Portal
              </button>
            )}

            <button
              onClick={onLogout}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-700 bg-slate-800/40 hover:bg-rose-950/20 hover:border-rose-950/30 text-xs text-slate-300"
            >
              <LogOut className="h-3.5 w-3.5 text-rose-400" /> Log Out
            </button>
          </div>
        </header>

        {twinApi.error && (
          <div className="glass-panel animate-slide-up rounded-lg border-rose-300/20 bg-rose-300/10 p-4 text-sm text-rose-100">
            {twinApi.error}
          </div>
        )}
        {twinApi.isLoading && (
          <div className="glass-panel animate-slide-up rounded-lg p-4 text-sm text-cyan-100">
            Loading live backend state...
          </div>
        )}
        
        <KpiGrid metrics={twinApi.metrics} />

        <section className="grid gap-6 xl:grid-cols-[1fr_0.9fr]">
          <div className="grid gap-6 lg:grid-cols-[0.8fr_1.2fr]">
            <PatientEventPanel
              onSubmit={twinApi.updateTwin}
              isUpdating={twinApi.isUpdating}
              disabled={twinApi.backendStatus !== "online"}
            />
            <DigitalTwinStateCard state={twinApi.twinState} />
          </div>
          <TrendChart data={twinApi.chartData} />
        </section>

        <section className="grid gap-6 lg:grid-cols-[1.05fr_0.95fr]">
          <SimulationPanel
            simulation={twinApi.simulation}
            onRunSimulation={twinApi.runSimulation}
            isSimulating={twinApi.isSimulating}
            disabled={twinApi.backendStatus !== "online" || twinApi.twinState === null}
          />
          <ActivityFeed events={twinApi.activity} />
        </section>
      </div>

      <ArchitectureModal isOpen={isArchitectureOpen} onClose={() => setIsArchitectureOpen(false)} />
    </main>
  );
}
