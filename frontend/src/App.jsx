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
  if (Number.isNaN(date.getTime())) return "-"
  return date.toLocaleDateString("pt-BR")
}

function formatCurrency(value) {
  const amount = Number(value || 0)
  return amount.toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  })
}

function translateStatus(status) {
  const map = {
    approved: "Aprovada",
    under_review: "Em análise",
    blocked: "Bloqueada",
    active: "Ativa",
  }
  return map[status] || status || "-"
}

function translateTransactionType(type) {
  const map = {
    transfer: "Transferência",
    deposit: "Depósito",
    withdraw: "Saque",
    payment: "Pagamento",
  }
  return map[type] || type || "-"
}

function translateAlertType(type) {
  const map = {
    high_amount: "Valor alto",
    unusual_behavior: "Comportamento incomum",
    multiple_transactions: "Múltiplas transações",
  }
  return map[type] || type || "-"
}

function getRiskLevel(score) {
  const value = Number(score || 0)

  if (value >= 80) {
    return {
      label: "Alto",
      className: "risk-score-high",
    }
  }

  if (value >= 40) {
    return {
      label: "Médio",
      className: "risk-score-medium",
    }
  }

  return {
    label: "Baixo",
    className: "risk-score-low",
  }
}

function getPriority(score) {
  const value = Number(score || 0)

  if (value >= 80) {
    return {
      label: "Crítica",
      className: "priority-critical",
    }
  }

  if (value >= 40) {
    return {
      label: "Atenção",
      className: "priority-warning",
    }
  }

  return {
    label: "Normal",
    className: "priority-normal",
  }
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
    <div className="chart-grid">
      {data.map((item) => {
        const height = `${(item.total / maxValue) * 160}px`

        return (
          <div key={item.date} className="chart-column">
            <span className="chart-value">{item.total}</span>

            <div className="chart-column-track">
              <div
                className="chart-column-bar"
                style={{ height, minHeight: "18px" }}
              />
            </div>

            <span className="chart-label">{item.date}</span>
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
    <div className="progress-grid">
      <div>
        <div className="progress-row">
          <span>Contas ativas</span>
          <span>{activeAccounts}</span>
        </div>
        <div className="progress-track">
          <div
            className="progress-fill progress-fill-active"
            style={{ width: `${activePercentage}%` }}
          />
        </div>
        <div className="progress-caption">
          {activePercentage}% das contas monitoradas
        </div>
      </div>

      <div>
        <div className="progress-row">
          <span>Contas bloqueadas</span>
          <span>{blockedAccounts}</span>
        </div>
        <div className="progress-track">
          <div
            className="progress-fill progress-fill-blocked"
            style={{ width: `${blockedPercentage}%` }}
          />
        </div>
        <div className="progress-caption">
          {blockedPercentage}% das contas monitoradas
        </div>
      </div>
    </div>
  )
}

function Sidebar({ currentPage, setCurrentPage, user, onLogout }) {
  const items = [
    { id: "dashboard", label: "Dashboard", icon: "◫" },
    { id: "accounts", label: "Contas", icon: "◩" },
    { id: "alerts", label: "Alertas", icon: "⚠" },
    { id: "transactions", label: "Transações", icon: "↗" },
  ]

  return (
    <aside className="sidebar">
      <div>
        <div className="sidebar-brand">
          <div className="sidebar-logo">AF</div>
          <div>
            <p className="sidebar-brand-eyebrow">Fintech Security</p>
            <h2 className="sidebar-title">Anti Fraud Bank</h2>
          </div>
        </div>

        <nav className="sidebar-nav">
          {items.map((item) => (
            <button
              key={item.id}
              type="button"
              className={`sidebar-link ${currentPage === item.id ? "sidebar-link-active" : ""}`}
              onClick={() => setCurrentPage(item.id)}
            >
              <span className="sidebar-link-icon">{item.icon}</span>
              <span>{item.label}</span>
            </button>
          ))}
        </nav>
      </div>

      <div className="sidebar-footer">
        <div className="sidebar-user-card">
          <p className="sidebar-user-name">{user?.name || "Administrador"}</p>
          <p className="sidebar-user-role">{user?.role || "admin"}</p>
        </div>

        <button type="button" className="sidebar-logout" onClick={onLogout}>
          Sair do painel
        </button>
      </div>
    </aside>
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
          <strong>Usuário padrão:</strong> admin@antifraud.com
          <br />
          <strong>Senha:</strong> 123456
        </div>
      </div>
    </div>
  )
}

function DashboardHome({
  loading,
  reloading,
  error,
  loadDashboardData,
  accounts,
  alerts,
  transactions,
  activeAccounts,
  blockedAccounts,
  highRiskAlerts,
  suspiciousTransactions,
  approvedTransactions,
  alertsPerDay,
}) {
  const systemStatus = error
    ? "Falha na comunicação"
    : loading
      ? "Carregando dados"
      : "Monitoramento ativo"

  return (
    <>
      <header className="topbar">
        <div>
          <p className="eyebrow">Projeto de Portfólio</p>
          <h1>Sistema Anti-Fraude Bancário</h1>
          <p className="topbar-description">
            Painel operacional para monitoramento de contas, alertas e risco de fraude
            integrado ao backend em Clojure.
          </p>
        </div>

        <div className="topbar-actions">
          <button
            className="refresh-button"
            onClick={() => loadDashboardData({ silent: true })}
            disabled={loading || reloading}
            type="button"
          >
            {reloading ? "Atualizando..." : "Atualizar dados"}
          </button>
        </div>
      </header>

      <section className="hero-banner">
        <div>
          <p className="hero-label">Status do sistema</p>
          <strong className="hero-status">{systemStatus}</strong>
          <p className="hero-text">
            A API consulta dados em tempo real dos endpoints protegidos de contas,
            alertas e transações.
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
              title="Transações suspeitas"
              value={suspiciousTransactions.length}
              subtitle={`${approvedTransactions.length} aprovadas pela análise`}
            />
          </section>

          <div className="content-grid section-spacing">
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

          <SectionCard
            title="Resumo operacional"
            action={<span className="section-chip">{transactions.length} transações</span>}
          >
            <div className="placeholder-grid">
              <div className="placeholder-card">
                <h3>Transações aprovadas</h3>
                <p>
                  {approvedTransactions.length} operações aprovadas pelo motor de análise.
                </p>
              </div>
              <div className="placeholder-card">
                <h3>Alertas críticos</h3>
                <p>
                  {highRiskAlerts.length} alertas com risco igual ou superior a 80.
                </p>
              </div>
            </div>
          </SectionCard>
        </>
      )}
    </>
  )
}

function AccountsPage({ accounts }) {
  return (
    <section className="page-section">
      <div className="page-header">
        <div>
          <p className="eyebrow">Gestão</p>
          <h1>Contas monitoradas</h1>
          <p className="topbar-description">
            Acompanhe as contas cadastradas e o status atual de operação.
          </p>
        </div>
      </div>

      <SectionCard
        title="Lista de contas"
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
                        {translateStatus(account.status)}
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
    </section>
  )
}

function AlertsPage({ alerts }) {
  return (
    <section className="page-section">
      <div className="page-header">
        <div>
          <p className="eyebrow">Monitoramento</p>
          <h1>Alertas de fraude</h1>
          <p className="topbar-description">
            Visualize alertas gerados automaticamente pelo motor antifraude.
          </p>
        </div>
      </div>

      <SectionCard
        title="Lista de alertas"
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
                  <th>Nível</th>
                  <th>Prioridade</th>
                  <th>Mensagem</th>
                  <th>Data</th>
                </tr>
              </thead>
              <tbody>
                {alerts.map((alert) => {
                  const riskLevel = getRiskLevel(alert.risk_score)
                  const priority = getPriority(alert.risk_score)

                  return (
                    <tr key={alert.id}>
                      <td>{alert.id}</td>
                      <td>{alert.account_id}</td>
                      <td>{alert.transaction_id}</td>
                      <td>{translateAlertType(alert.alert_type)}</td>
                      <td>
                        <span className={`risk-score ${riskLevel.className}`}>
                          {alert.risk_score}
                        </span>
                      </td>
                      <td>{riskLevel.label}</td>
                      <td>
                        <span className={`priority-badge ${priority.className}`}>
                          {priority.label}
                        </span>
                      </td>
                      <td>{alert.message}</td>
                      <td>{formatDate(alert.created_at)}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </SectionCard>
    </section>
  )
}

function TransactionsPage({ transactions, loading, error, onRefresh }) {
  const [activeFilter, setActiveFilter] = useState("all")

  const approvedTransactions = useMemo(
    () => transactions.filter((transaction) => transaction.status === "approved"),
    [transactions]
  )

  const underReviewTransactions = useMemo(
    () => transactions.filter((transaction) => transaction.status === "under_review"),
    [transactions]
  )

  const suspiciousTransactions = useMemo(
    () => transactions.filter((transaction) => Number(transaction.is_suspicious) === 1),
    [transactions]
  )

  const filteredTransactions = useMemo(() => {
    if (activeFilter === "approved") return approvedTransactions
    if (activeFilter === "under_review") return underReviewTransactions
    if (activeFilter === "suspicious") return suspiciousTransactions
    return transactions
  }, [
    activeFilter,
    transactions,
    approvedTransactions,
    underReviewTransactions,
    suspiciousTransactions,
  ])

  const totalFilteredAmount = useMemo(
    () => filteredTransactions.reduce((acc, item) => acc + Number(item.amount || 0), 0),
    [filteredTransactions]
  )

  const filterOptions = [
    { id: "all", label: "Todas", total: transactions.length },
    { id: "approved", label: "Aprovadas", total: approvedTransactions.length },
    { id: "under_review", label: "Em análise", total: underReviewTransactions.length },
    { id: "suspicious", label: "Suspeitas", total: suspiciousTransactions.length },
  ]

  return (
    <section className="page-section">
      <div className="page-header">
        <div>
          <p className="eyebrow">Operações</p>
          <h1>Transações</h1>
          <p className="topbar-description">
            Lista real de transações consultadas do backend, com status, risco e conta de origem.
          </p>
        </div>

        <div className="topbar-actions">
          <button className="refresh-button" onClick={onRefresh} disabled={loading} type="button">
            {loading ? "Atualizando..." : "Atualizar transações"}
          </button>
        </div>
      </div>

      {error ? (
        <div className="error-box">
          <strong>Erro:</strong> {error}
        </div>
      ) : null}

      <section className="stats-grid">
        <StatCard
          title="Total de transações"
          value={transactions.length}
          subtitle="Operações retornadas pela API"
          highlight
        />
        <StatCard
          title="Aprovadas"
          value={approvedTransactions.length}
          subtitle="Status aprovado"
        />
        <StatCard
          title="Em análise"
          value={underReviewTransactions.length}
          subtitle="Operações sob revisão"
        />
        <StatCard
          title="Volume filtrado"
          value={formatCurrency(totalFilteredAmount)}
          subtitle={`Total do filtro: ${filterOptions.find((item) => item.id === activeFilter)?.label}`}
        />
      </section>

      <SectionCard
        title="Filtros de transações"
        action={<span className="section-chip">{filteredTransactions.length} registros</span>}
      >
        <div className="filter-group">
          {filterOptions.map((option) => (
            <button
              key={option.id}
              type="button"
              className={`filter-chip ${activeFilter === option.id ? "filter-chip-active" : ""}`}
              onClick={() => setActiveFilter(option.id)}
            >
              <span>{option.label}</span>
              <strong>{option.total}</strong>
            </button>
          ))}
        </div>
      </SectionCard>

      <SectionCard
        title="Lista de transações"
        action={<span className="section-chip">{filteredTransactions.length} no filtro</span>}
      >
        {loading ? (
          <div className="loading-box">Carregando transações...</div>
        ) : filteredTransactions.length === 0 ? (
          <p className="empty-state">Nenhuma transação encontrada para este filtro.</p>
        ) : (
          <div className="table-wrapper">
            <table>
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Conta</th>
                  <th>E-mail</th>
                  <th>Tipo</th>
                  <th>Valor</th>
                  <th>Destino</th>
                  <th>Status</th>
                  <th>Risk Score</th>
                  <th>Nível</th>
                  <th>Prioridade</th>
                  <th>Fraude</th>
                  <th>Data</th>
                </tr>
              </thead>
              <tbody>
                {filteredTransactions.map((transaction) => {
                  const riskLevel = getRiskLevel(transaction.risk_score)
                  const priority = getPriority(transaction.risk_score)

                  return (
                    <tr key={transaction.id}>
                      <td>{transaction.id}</td>
                      <td>{transaction.account_name || transaction.account_id}</td>
                      <td>{transaction.account_email || "-"}</td>
                      <td>{translateTransactionType(transaction.type)}</td>
                      <td>{formatCurrency(transaction.amount)}</td>
                      <td>{transaction.target_account || "-"}</td>
                      <td>
                        <span
                          className={`status-badge ${
                            transaction.status === "approved"
                              ? "status-active"
                              : "status-blocked"
                          }`}
                        >
                          {translateStatus(transaction.status)}
                        </span>
                      </td>
                      <td>
                        <span className={`risk-score ${riskLevel.className}`}>
                          {transaction.risk_score}
                        </span>
                      </td>
                      <td>{riskLevel.label}</td>
                      <td>
                        <span className={`priority-badge ${priority.className}`}>
                          {priority.label}
                        </span>
                      </td>
                      <td>{Number(transaction.is_suspicious) === 1 ? "Sim" : "Não"}</td>
                      <td>{formatDate(transaction.created_at)}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </SectionCard>
    </section>
  )
}

function Dashboard({ token, user, onLogout }) {
  const [currentPage, setCurrentPage] = useState("dashboard")
  const [accounts, setAccounts] = useState([])
  const [alerts, setAlerts] = useState([])
  const [transactions, setTransactions] = useState([])
  const [loading, setLoading] = useState(true)
  const [reloading, setReloading] = useState(false)
  const [transactionsLoading, setTransactionsLoading] = useState(false)
  const [error, setError] = useState("")
  const [transactionsError, setTransactionsError] = useState("")

  async function loadDashboardData({ silent = false } = {}) {
    try {
      setError("")
      setTransactionsError("")

      if (silent) {
        setReloading(true)
      } else {
        setLoading(true)
      }

      const headers = {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      }

      const [accountsResponse, alertsResponse, transactionsResponse] = await Promise.all([
        fetch(`${API_URL}/accounts`, { headers }),
        fetch(`${API_URL}/alerts`, { headers }),
        fetch(`${API_URL}/transactions`, { headers }),
      ])

      if (
        accountsResponse.status === 401 ||
        alertsResponse.status === 401 ||
        transactionsResponse.status === 401
      ) {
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

      if (!transactionsResponse.ok) {
        throw new Error("Não foi possível carregar as transações.")
      }

      const accountsJson = await accountsResponse.json()
      const alertsJson = await alertsResponse.json()
      const transactionsJson = await transactionsResponse.json()

      setAccounts(accountsJson.data || [])
      setAlerts(alertsJson.data || [])
      setTransactions(transactionsJson.data || [])
    } catch (err) {
      setError(err.message || "Erro ao carregar dashboard.")
    } finally {
      setLoading(false)
      setReloading(false)
    }
  }

  async function loadTransactions({ silent = false } = {}) {
    try {
      setTransactionsError("")
      setTransactionsLoading(true)

      const response = await fetch(`${API_URL}/transactions`, {
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
      })

      if (response.status === 401) {
        localStorage.removeItem(TOKEN_KEY)
        localStorage.removeItem(USER_KEY)
        onLogout()
        return
      }

      if (!response.ok) {
        throw new Error("Não foi possível carregar as transações.")
      }

      const json = await response.json()
      setTransactions(json.data || [])
    } catch (err) {
      setTransactionsError(err.message || "Erro ao carregar transações.")
      if (!silent) {
        setTransactions([])
      }
    } finally {
      setTransactionsLoading(false)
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

  const suspiciousTransactions = useMemo(
    () => transactions.filter((transaction) => Number(transaction.is_suspicious) === 1),
    [transactions]
  )

  const approvedTransactions = useMemo(
    () => transactions.filter((transaction) => transaction.status === "approved"),
    [transactions]
  )

  const alertsPerDay = useMemo(() => groupAlertsByDay(alerts), [alerts])

  return (
    <div className="dashboard-layout">
      <Sidebar
        currentPage={currentPage}
        setCurrentPage={setCurrentPage}
        user={user}
        onLogout={onLogout}
      />

      <main className="main-content">
        {currentPage === "dashboard" && (
          <DashboardHome
            loading={loading}
            reloading={reloading}
            error={error}
            loadDashboardData={loadDashboardData}
            accounts={accounts}
            alerts={alerts}
            transactions={transactions}
            activeAccounts={activeAccounts}
            blockedAccounts={blockedAccounts}
            highRiskAlerts={highRiskAlerts}
            suspiciousTransactions={suspiciousTransactions}
            approvedTransactions={approvedTransactions}
            alertsPerDay={alertsPerDay}
          />
        )}

        {currentPage === "accounts" && <AccountsPage accounts={accounts} />}
        {currentPage === "alerts" && <AlertsPage alerts={alerts} />}
        {currentPage === "transactions" && (
          <TransactionsPage
            transactions={transactions}
            loading={transactionsLoading}
            error={transactionsError}
            onRefresh={() => loadTransactions({ silent: true })}
          />
        )}
      </main>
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

  return <Dashboard token={auth.token} user={auth.user} onLogout={handleLogout} />
}

export default App