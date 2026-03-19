import { useEffect, useMemo, useState } from "react"
import "./App.css"

const API_URL = "http://localhost:3001"
const TOKEN_KEY = "antiFraudToken"
const USER_KEY = "antiFraudUser"

function formatDate(dateString) {
  if (!dateString) return "-"
  const date = new Date(dateString)
  if (Number.isNaN(date.getTime())) return dateString
  return date.toLocaleString("pt-BR")
}

function formatShortDate(dateString) {
  if (!dateString) return "-"
  const date = new Date(dateString)
  if (Number.isNaN(date.getTime())) return dateString
  return date.toLocaleDateString("pt-BR")
}

function groupAlertsByDay(alerts) {
  const grouped = alerts.reduce((acc, alert) => {
    const key = formatShortDate(alert.created_at)
    acc[key] = (acc[key] || 0) + 1
    return acc
  }, {})

  return Object.entries(grouped)
    .map(([date, total]) => ({ date, total }))
    .slice(-7)
}

function StatCard({ title, value, subtitle, highlight = false }) {
  return (
    <div className={`stat-card ${highlight ? "stat-card-highlight" : ""}`}>
      <p className="stat-card-label">{title}</p>
      <h3 className="stat-card-value">{value}</h3>
      <p className="stat-card-subtitle">{subtitle}</p>
    </div>
  )
}

function SectionCard({ title, children, action }) {
  return (
    <section className="section-card">
      <div className="section-card-header">
        <div>
          <h2>{title}</h2>
        </div>
        {action ? <div>{action}</div> : null}
      </div>
      {children}
    </section>
  )
}

function AlertsBarChart({ data }) {
  const maxValue = Math.max(...data.map((item) => item.total), 1)

  return (
    <div
      style={{
        display: "grid",
        gridTemplateColumns: `repeat(${Math.max(data.length, 1)}, minmax(0, 1fr))`,
        gap: "14px",
        alignItems: "end",
        minHeight: "240px",
        paddingTop: "12px",
      }}
    >
      {data.map((item) => {
        const height = `${(item.total / maxValue) * 160}px`

        return (
          <div
            key={item.date}
            style={{
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "flex-end",
              gap: "10px",
            }}
          >
            <span
              style={{
                fontSize: "0.85rem",
                color: "#cbd5e1",
                fontWeight: 700,
              }}
            >
              {item.total}
            </span>

            <div
              style={{
                width: "100%",
                maxWidth: "70px",
                height: "180px",
                display: "flex",
                alignItems: "flex-end",
                justifyContent: "center",
                background: "rgba(255,255,255,0.03)",
                borderRadius: "18px",
                padding: "10px",
                border: "1px solid rgba(148, 163, 184, 0.10)",
              }}
            >
              <div
                style={{
                  width: "100%",
                  height,
                  minHeight: "18px",
                  borderRadius: "14px",
                  background:
                    "linear-gradient(180deg, rgba(124,58,237,1) 0%, rgba(37,99,235,1) 100%)",
                  boxShadow: "0 10px 24px rgba(37,99,235,0.28)",
                }}
              />
            </div>

            <span
              style={{
                fontSize: "0.78rem",
                color: "#94a3b8",
                textAlign: "center",
              }}
            >
              {item.date}
            </span>
          </div>
        )
      })}
    </div>
  )
}

function AccountsStatusChart({ totalAccounts, activeAccounts, blockedAccounts }) {
  const activePercentage =
    totalAccounts > 0 ? Math.round((activeAccounts / totalAccounts) * 100) : 0
  const blockedPercentage =
    totalAccounts > 0 ? Math.round((blockedAccounts / totalAccounts) * 100) : 0

  return (
    <div style={{ display: "grid", gap: "18px" }}>
      <div>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            marginBottom: "8px",
            color: "#e5e7eb",
            fontWeight: 600,
          }}
        >
          <span>Contas ativas</span>
          <span>{activeAccounts}</span>
        </div>
        <div
          style={{
            width: "100%",
            height: "14px",
            background: "rgba(255,255,255,0.06)",
            borderRadius: "999px",
            overflow: "hidden",
          }}
        >
          <div
            style={{
              width: `${activePercentage}%`,
              height: "100%",
              background: "linear-gradient(90deg, #22c55e 0%, #16a34a 100%)",
              borderRadius: "999px",
            }}
          />
        </div>
        <div style={{ marginTop: "6px", color: "#94a3b8", fontSize: "0.85rem" }}>
          {activePercentage}% das contas monitoradas
        </div>
      </div>

      <div>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            marginBottom: "8px",
            color: "#e5e7eb",
            fontWeight: 600,
          }}
        >
          <span>Contas bloqueadas</span>
          <span>{blockedAccounts}</span>
        </div>
        <div
          style={{
            width: "100%",
            height: "14px",
            background: "rgba(255,255,255,0.06)",
            borderRadius: "999px",
            overflow: "hidden",
          }}
        >
          <div
            style={{
              width: `${blockedPercentage}%`,
              height: "100%",
              background: "linear-gradient(90deg, #ef4444 0%, #dc2626 100%)",
              borderRadius: "999px",
            }}
          />
        </div>
        <div style={{ marginTop: "6px", color: "#94a3b8", fontSize: "0.85rem" }}>
          {blockedPercentage}% das contas monitoradas
        </div>
      </div>
    </div>
  )
}

function LoginScreen({ onLoginSuccess }) {
  const [email, setEmail] = useState("admin@antifraud.com")
  const [password, setPassword] = useState("123456")
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")

  async function handleSubmit(event) {
    event.preventDefault()

    try {
      setLoading(true)
      setError("")

      const response = await fetch(`${API_URL}/login`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ email, password }),
      })

      const json = await response.json()

      if (!response.ok || !json.success) {
        throw new Error(json.message || "Não foi possível realizar o login.")
      }

      const token = json.data?.token
      const user = json.data?.user

      if (!token) {
        throw new Error("Token não recebido no login.")
      }

      localStorage.setItem(TOKEN_KEY, token)
      localStorage.setItem(USER_KEY, JSON.stringify(user || {}))

      onLoginSuccess({ token, user })
    } catch (err) {
      setError(err.message || "Erro ao realizar login.")
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="login-page">
      <div className="login-card">
        <p className="eyebrow">Acesso Seguro</p>
        <h1 className="login-title">Sistema Anti-Fraude Bancário</h1>
        <p className="login-description">
          Entre com seu usuário administrativo para acessar o painel de monitoramento,
          alertas e risco transacional.
        </p>

        <form className="login-form" onSubmit={handleSubmit}>
          <label className="login-label">
            E-mail
            <input
              className="login-input"
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="Digite seu e-mail"
              required
            />
          </label>

          <label className="login-label">
            Senha
            <input
              className="login-input"
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="Digite sua senha"
              required
            />
          </label>

          {error ? <div className="login-error">{error}</div> : null}

          <button className="login-button" type="submit" disabled={loading}>
            {loading ? "Entrando..." : "Entrar no painel"}
          </button>
        </form>

        <div className="login-help">
          <strong>Usuário padrão:</strong> admin@antifraud.com<br />
          <strong>Senha:</strong> 123456
        </div>
      </div>
    </div>
  )
}

function Dashboard({ token, user, onLogout }) {
  const [accounts, setAccounts] = useState([])
  const [alerts, setAlerts] = useState([])
  const [loading, setLoading] = useState(true)
  const [reloading, setReloading] = useState(false)
  const [error, setError] = useState("")

  async function loadDashboardData({ silent = false } = {}) {
    try {
      setError("")
      if (silent) {
        setReloading(true)
      } else {
        setLoading(true)
      }

      const headers = {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      }

      const [accountsResponse, alertsResponse] = await Promise.all([
        fetch(`${API_URL}/accounts`, { headers }),
        fetch(`${API_URL}/alerts`, { headers }),
      ])

      if (accountsResponse.status === 401 || alertsResponse.status === 401) {
        localStorage.removeItem(TOKEN_KEY)
        localStorage.removeItem(USER_KEY)
        onLogout()
        return
      }

      if (!accountsResponse.ok) {
        throw new Error("Não foi possível carregar as contas.")
      }

      if (!alertsResponse.ok) {
        throw new Error("Não foi possível carregar os alertas.")
      }

      const accountsJson = await accountsResponse.json()
      const alertsJson = await alertsResponse.json()

      setAccounts(accountsJson.data || [])
      setAlerts(alertsJson.data || [])
    } catch (err) {
      setError(err.message || "Erro ao carregar dashboard.")
    } finally {
      setLoading(false)
      setReloading(false)
    }
  }

  useEffect(() => {
    loadDashboardData()
  }, [])

  const blockedAccounts = useMemo(
    () => accounts.filter((account) => account.status === "blocked"),
    [accounts]
  )

  const activeAccounts = useMemo(
    () => accounts.filter((account) => account.status === "active"),
    [accounts]
  )

  const highRiskAlerts = useMemo(
    () => alerts.filter((alert) => Number(alert.risk_score) >= 80),
    [alerts]
  )

  const alertsPerDay = useMemo(() => groupAlertsByDay(alerts), [alerts])

  const systemStatus = error
    ? "Falha na comunicação"
    : loading
      ? "Carregando dados"
      : "Monitoramento ativo"

  return (
    <div className="app-shell">
      <header className="topbar">
        <div>
          <p className="eyebrow">Projeto de Portfólio</p>
          <h1>Sistema Anti-Fraude Bancário</h1>
          <p className="topbar-description">
            Painel operacional para monitoramento de contas, alertas e risco de
            fraude integrado ao backend em Clojure.
          </p>
        </div>

        <div className="topbar-actions topbar-actions-column">
          <div className="user-pill">
            {user?.name || "Administrador"}
          </div>
          <div className="action-row">
            <button
              className="refresh-button"
              onClick={() => loadDashboardData({ silent: true })}
              disabled={loading || reloading}
            >
              {reloading ? "Atualizando..." : "Atualizar dados"}
            </button>

            <button className="logout-button" onClick={onLogout}>
              Sair
            </button>
          </div>
        </div>
      </header>

      <section className="hero-banner">
        <div>
          <p className="hero-label">Status do sistema</p>
          <strong className="hero-status">{systemStatus}</strong>
          <p className="hero-text">
            A API consulta dados em tempo real dos endpoints protegidos de contas e alertas.
          </p>
        </div>

        <div className="hero-badge-group">
          <span className="hero-badge">Backend Clojure</span>
          <span className="hero-badge">Frontend React</span>
          <span className="hero-badge">JWT Auth</span>
        </div>
      </section>

      {error ? (
        <div className="error-box">
          <strong>Erro:</strong> {error}
        </div>
      ) : null}

      {loading ? (
        <div className="loading-box">Carregando dashboard...</div>
      ) : (
        <>
          <section className="stats-grid">
            <StatCard
              title="Total de contas"
              value={accounts.length}
              subtitle={`${activeAccounts.length} ativas no sistema`}
              highlight
            />
            <StatCard
              title="Contas bloqueadas"
              value={blockedAccounts.length}
              subtitle="Bloqueadas automaticamente por risco"
            />
            <StatCard
              title="Alertas gerados"
              value={alerts.length}
              subtitle="Ocorrências registradas pelo motor antifraude"
            />
            <StatCard
              title="Alertas de alto risco"
              value={highRiskAlerts.length}
              subtitle="Risco igual ou superior a 80"
            />
          </section>

          <div className="content-grid" style={{ marginBottom: "20px" }}>
            <SectionCard
              title="Alertas por dia"
              action={
                <span className="section-chip">
                  Últimos {Math.max(alertsPerDay.length, 0)} dias
                </span>
              }
            >
              {alertsPerDay.length === 0 ? (
                <p className="empty-state">Sem alertas suficientes para gerar gráfico.</p>
              ) : (
                <AlertsBarChart data={alertsPerDay} />
              )}
            </SectionCard>

            <SectionCard
              title="Distribuição de contas"
              action={<span className="section-chip">{accounts.length} contas</span>}
            >
              <AccountsStatusChart
                totalAccounts={accounts.length}
                activeAccounts={activeAccounts.length}
                blockedAccounts={blockedAccounts.length}
              />
            </SectionCard>
          </div>

          <div className="content-grid">
            <SectionCard
              title="Contas monitoradas"
              action={<span className="section-chip">{accounts.length} registros</span>}
            >
              {accounts.length === 0 ? (
                <p className="empty-state">Nenhuma conta cadastrada ainda.</p>
              ) : (
                <div className="table-wrapper">
                  <table>
                    <thead>
                      <tr>
                        <th>ID</th>
                        <th>Nome</th>
                        <th>E-mail</th>
                        <th>Status</th>
                        <th>Criada em</th>
                      </tr>
                    </thead>
                    <tbody>
                      {accounts.map((account) => (
                        <tr key={account.id}>
                          <td>{account.id}</td>
                          <td>{account.name}</td>
                          <td>{account.email}</td>
                          <td>
                            <span
                              className={`status-badge ${
                                account.status === "blocked"
                                  ? "status-blocked"
                                  : "status-active"
                              }`}
                            >
                              {account.status}
                            </span>
                          </td>
                          <td>{formatDate(account.created_at)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </SectionCard>

            <SectionCard
              title="Alertas de fraude"
              action={<span className="section-chip">{alerts.length} alertas</span>}
            >
              {alerts.length === 0 ? (
                <p className="empty-state">Nenhum alerta registrado até o momento.</p>
              ) : (
                <div className="table-wrapper">
                  <table>
                    <thead>
                      <tr>
                        <th>ID</th>
                        <th>Conta</th>
                        <th>Transação</th>
                        <th>Tipo</th>
                        <th>Risk Score</th>
                        <th>Mensagem</th>
                        <th>Data</th>
                      </tr>
                    </thead>
                    <tbody>
                      {alerts.map((alert) => (
                        <tr key={alert.id}>
                          <td>{alert.id}</td>
                          <td>{alert.account_id}</td>
                          <td>{alert.transaction_id}</td>
                          <td>{alert.alert_type}</td>
                          <td>
                            <span className="risk-score">{alert.risk_score}</span>
                          </td>
                          <td>{alert.message}</td>
                          <td>{formatDate(alert.created_at)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </SectionCard>
          </div>
        </>
      )}
    </div>
  )
}

function App() {
  const [auth, setAuth] = useState(() => {
    const token = localStorage.getItem(TOKEN_KEY)
    const userRaw = localStorage.getItem(USER_KEY)

    return {
      token: token || "",
      user: userRaw ? JSON.parse(userRaw) : null,
    }
  })

  function handleLoginSuccess({ token, user }) {
    setAuth({ token, user })
  }

  function handleLogout() {
    localStorage.removeItem(TOKEN_KEY)
    localStorage.removeItem(USER_KEY)
    setAuth({ token: "", user: null })
  }

  if (!auth.token) {
    return <LoginScreen onLoginSuccess={handleLoginSuccess} />
  }

  return (
    <Dashboard
      token={auth.token}
      user={auth.user}
      onLogout={handleLogout}
    />
  )
}

export default App