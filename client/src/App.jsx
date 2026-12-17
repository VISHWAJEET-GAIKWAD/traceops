import { useEffect, useState, useCallback, useMemo } from 'react';
import {
  Activity,
  AlertTriangle,
  LogOut,
  Plus,
  RefreshCw,
  ScrollText,
  Search,
  Server,
  X,
} from 'lucide-react';
import { api } from './api/client';

function AuthView({ onAuth }) {
  const [mode, setMode] = useState('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('vishwa@traceops.dev');
  const [password, setPassword] = useState('password123');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const endpoint = mode === 'login' ? '/auth/login' : '/auth/register';
      const payload = mode === 'login' ? { email, password } : { name, email, password };
      const { data } = await api.post(endpoint, payload);
      localStorage.setItem('traceops_token', data.data.token);
      onAuth(data.data.user);
    } catch (err) {
      setError(err.response?.data?.message || 'Authentication failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-wrap">
      <div className="panel auth-card">
        <div className="row" style={{ marginBottom: 18 }}>
          <div className="logo-mark" style={{ marginBottom: 0 }}>
            <Activity size={18} />
          </div>
          <div>
            <div style={{ fontWeight: 700, fontSize: 16 }}>TraceOps</div>
            <div style={{ color: 'var(--muted)', fontSize: 11 }}>Observability Console</div>
          </div>
        </div>
        <form onSubmit={handleSubmit} style={{ display: 'grid', gap: 10 }}>
          {mode === 'register' && (
            <input
              className="input"
              placeholder="Full name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          )}
          <input
            className="input"
            type="email"
            placeholder="Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
          <input
            className="input"
            type="password"
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
          {error && <div className="error-text">{error}</div>}
          <button
            className="btn btn-primary"
            type="submit"
            disabled={loading}
            style={{ justifyContent: 'center', padding: '8px 12px' }}
          >
            {loading ? 'Please wait...' : mode === 'login' ? 'Sign In' : 'Create Account'}
          </button>
        </form>
        <div style={{ marginTop: 12, textAlign: 'center' }}>
          <button className="btn btn-sm" onClick={() => setMode(mode === 'login' ? 'register' : 'login')}>
            {mode === 'login' ? 'Need an account? Register' : 'Already have an account? Sign In'}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function App() {
  const [user, setUser] = useState(null);
  const [tab, setTab] = useState('overview');
  const [overview, setOverview] = useState(null);
  const [services, setServices] = useState([]);
  const [logs, setLogs] = useState([]);
  const [incidents, setIncidents] = useState([]);

  const [selectedService, setSelectedService] = useState(null);
  const [selectedIncident, setSelectedIncident] = useState(null);
  const [selectedLog, setSelectedLog] = useState(null);
  const [levelFilter, setLevelFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');

  const [newServiceName, setNewServiceName] = useState('');
  const [newServiceEnv, setNewServiceEnv] = useState('production');
  const [createdApiKey, setCreatedApiKey] = useState('');
  const [error, setError] = useState('');
  const [autoRefresh, setAutoRefresh] = useState(false);

  const loadAll = useCallback(async () => {
    try {
      setError('');
      const [ov, sv, lg, inc] = await Promise.all([
        api.get('/analytics/overview'),
        api.get('/services'),
        api.get('/logs?limit=100'),
        api.get('/incidents'),
      ]);
      const svcList = sv.data.data.services;
      const logList = lg.data.data.logs;
      const incList = inc.data.data.incidents;

      setOverview(ov.data.data);
      setServices(svcList);
      setLogs(logList);
      setIncidents(incList);

      if (!selectedService && svcList.length > 0) setSelectedService(svcList[0]);
      if (!selectedLog && logList.length > 0) setSelectedLog(logList[0]);
      if (!selectedIncident && incList.length > 0) setSelectedIncident(incList[0]);
    } catch (err) {
      if (err.response?.status === 401) {
        localStorage.removeItem('traceops_token');
        setUser(null);
      } else {
        setError('Failed to load telemetry data');
      }
    }
  }, [selectedService, selectedLog, selectedIncident]);

  useEffect(() => {
    const token = localStorage.getItem('traceops_token');
    if (!token) return;
    api
      .get('/auth/me')
      .then((res) => setUser(res.data.data.user))
      .catch(() => localStorage.removeItem('traceops_token'));
  }, []);

  useEffect(() => {
    if (user) loadAll();
  }, [user, loadAll]);

  useEffect(() => {
    if (!user || !autoRefresh) return;
    const timer = setInterval(() => {
      loadAll();
    }, 5000);
    return () => clearInterval(timer);
  }, [user, autoRefresh, loadAll]);

  const levelCounts = useMemo(() => {
    const counts = { all: logs.length, debug: 0, info: 0, warn: 0, error: 0, fatal: 0 };
    for (const l of logs) {
      if (counts[l.level] !== undefined) counts[l.level] += 1;
    }
    return counts;
  }, [logs]);

  const filteredLogs = useMemo(() => {
    return logs.filter((l) => {
      const matchLevel = levelFilter === 'all' || l.level === levelFilter;
      const q = searchQuery.trim().toLowerCase();
      const matchText =
        !q ||
        l.message.toLowerCase().includes(q) ||
        (l.service?.name || '').toLowerCase().includes(q);
      return matchLevel && matchText;
    });
  }, [logs, levelFilter, searchQuery]);

  const openIncidentsByService = useMemo(() => {
    const map = {};
    for (const inc of incidents) {
      if (inc.status === 'open' || inc.status === 'acknowledged') {
        const sid = inc.service?._id || inc.service;
        map[sid] = (map[sid] || 0) + 1;
      }
    }
    return map;
  }, [incidents]);

  const handleCreateService = async (e) => {
    e.preventDefault();
    if (!newServiceName.trim()) return;
    try {
      setError('');
      const { data } = await api.post('/services', {
        name: newServiceName.trim(),
        environment: newServiceEnv,
      });
      setCreatedApiKey(data.data.apiKey);
      setNewServiceName('');
      loadAll();
    } catch (err) {
      setError(err.response?.data?.message || 'Could not create service');
    }
  };

  const handleIncidentStatus = async (id, status) => {
    try {
      const { data } = await api.patch(`/incidents/${id}`, { status });
      setSelectedIncident((prev) => (prev?._id === id ? { ...prev, ...data.data.incident } : prev));
      loadAll();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update incident');
    }
  };

  const handleRotateKey = async (id, name) => {
    if (!window.confirm(`Rotate API key for "${name}"? The old key will stop working immediately.`)) {
      return;
    }
    try {
      setError('');
      const { data } = await api.post(`/services/${id}/rotate-key`);
      setCreatedApiKey(data.data.apiKey);
      loadAll();
    } catch (err) {
      setError(err.response?.data?.message || 'Could not rotate API key');
    }
  };

  const handleDeleteService = async (id, name) => {
    if (!window.confirm(`Delete service "${name}"?`)) return;
    try {
      setError('');
      await api.delete(`/services/${id}`);
      if (selectedService?._id === id) setSelectedService(null);
      loadAll();
    } catch (err) {
      setError(err.response?.data?.message || 'Could not delete service');
    }
  };

  if (!user) return <AuthView onAuth={setUser} />;

  const pageTitle = {
    overview: 'Service Map & Overview',
    logs: 'Log Explorer',
    incidents: 'Incidents & Alerts',
    services: 'Services & API Keys',
  }[tab];

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="logo-mark" title="TraceOps">
          <Activity size={18} />
        </div>
        <button
          className={`nav-icon ${tab === 'overview' ? 'active' : ''}`}
          title="Service Map & Overview"
          onClick={() => setTab('overview')}
        >
          <Activity size={18} />
        </button>
        <button
          className={`nav-icon ${tab === 'logs' ? 'active' : ''}`}
          title="Log Explorer"
          onClick={() => setTab('logs')}
        >
          <ScrollText size={18} />
        </button>
        <button
          className={`nav-icon ${tab === 'incidents' ? 'active' : ''}`}
          title="Incidents"
          onClick={() => setTab('incidents')}
        >
          <AlertTriangle size={18} />
          {overview?.incidentCounts?.open > 0 && (
            <span className="nav-badge">{overview.incidentCounts.open}</span>
          )}
        </button>
        <button
          className={`nav-icon ${tab === 'services' ? 'active' : ''}`}
          title="Services"
          onClick={() => setTab('services')}
        >
          <Server size={18} />
        </button>
        <div style={{ flex: 1 }} />
        <button
          className="nav-icon"
          title="Logout"
          onClick={() => {
            localStorage.removeItem('traceops_token');
            setUser(null);
          }}
        >
          <LogOut size={18} />
        </button>
      </aside>

      <div className="main-area">
        <header className="topbar">
          <div className="topbar-title">
            <span>TraceOps</span>
            <span style={{ color: 'var(--muted)', fontWeight: 400 }}>/ {pageTitle}</span>
            <span className="pill-live">
              <span className="dot-live" /> Live
            </span>
          </div>
          <div className="row">
            <span style={{ color: 'var(--muted)', fontSize: 12 }}>{user.email}</span>
            <button
              className={`btn btn-sm ${autoRefresh ? 'btn-primary' : ''}`}
              onClick={() => setAutoRefresh((prev) => !prev)}
              title="Auto-refresh every 5 seconds"
            >
              {autoRefresh ? 'Auto: ON (5s)' : 'Auto: OFF'}
            </button>
            <button className="btn btn-sm" onClick={loadAll}>
              <RefreshCw size={12} /> Refresh
            </button>
          </div>
        </header>

        <main className="workspace">
          {error && <div className="error-text">{error}</div>}

          {tab === 'overview' && overview && (
            <>
              <div className="stats-row">
                <div className="panel">
                  <div className="stat-label">Monitored Services</div>
                  <div className="stat-num">{overview.totalServices}</div>
                </div>
                <div className="panel">
                  <div className="stat-label">Ingested Logs</div>
                  <div className="stat-num">{overview.totalLogs}</div>
                </div>
                <div className="panel">
                  <div className="stat-label">Errors (24h)</div>
                  <div className="stat-num" style={{ color: 'var(--danger)' }}>
                    {overview.recentErrors24h}
                  </div>
                </div>
                <div className="panel">
                  <div className="stat-label">Open Incidents</div>
                  <div className="stat-num" style={{ color: 'var(--warn)' }}>
                    {(overview.incidentCounts.open || 0) +
                      (overview.incidentCounts.acknowledged || 0)}
                  </div>
                </div>
              </div>

              <div className="service-map">
                <div className="map-canvas">
                  {services.map((svc) => {
                    const activeAlerts = openIncidentsByService[svc._id] || 0;
                    const isSelected = selectedService?._id === svc._id;
                    return (
                      <div
                        key={svc._id}
                        className={`map-node ${activeAlerts > 0 ? 'alert' : ''} ${
                          isSelected ? 'selected' : ''
                        }`}
                        onClick={() => setSelectedService(svc)}
                      >
                        <div className="node-ring">
                          <Server size={18} />
                        </div>
                        <div style={{ fontWeight: 600 }}>{svc.name}</div>
                        <div style={{ color: 'var(--muted)', fontSize: 11 }}>{svc.environment}</div>
                        {activeAlerts > 0 && (
                          <div style={{ marginTop: 6 }}>
                            <span className="badge badge-open">{activeAlerts} open incident</span>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>

                <div className="panel">
                  <div className="stat-label" style={{ marginBottom: 10 }}>
                    Service Inspector
                  </div>
                  {selectedService ? (
                    <div style={{ display: 'grid', gap: 10 }}>
                      <div style={{ fontSize: 16, fontWeight: 700 }}>{selectedService.name}</div>
                      <div className="row">
                        <span className={`badge badge-${selectedService.status}`}>
                          {selectedService.status}
                        </span>
                        <span style={{ color: 'var(--muted)', fontSize: 12 }}>
                          {selectedService.environment}
                        </span>
                      </div>
                      <div style={{ color: 'var(--muted)', fontSize: 12 }}>
                        {selectedService.description || 'No description provided.'}
                      </div>
                      <div style={{ borderTop: '1px solid var(--border)', paddingTop: 10 }}>
                        <div className="stat-label">API Key Prefix</div>
                        <div style={{ fontFamily: 'var(--mono)', marginTop: 4 }}>
                          {selectedService.apiKeyPrefix}...
                        </div>
                      </div>
                      <button
                        className="btn btn-primary btn-sm"
                        style={{ justifyContent: 'center' }}
                        onClick={() => setTab('logs')}
                      >
                        View Logs
                      </button>
                    </div>
                  ) : (
                    <div style={{ color: 'var(--muted)' }}>Click a service node to inspect.</div>
                  )}
                </div>
              </div>
            </>
          )}

          {tab === 'logs' && (
            <div className="log-explorer">
              <div className="pane">
                <div className="pane-head">Level Facets</div>
                <div className="pane-body">
                  {['all', 'fatal', 'error', 'warn', 'info', 'debug'].map((lvl) => (
                    <div
                      key={lvl}
                      className={`facet-item ${levelFilter === lvl ? 'active' : ''}`}
                      onClick={() => setLevelFilter(lvl)}
                    >
                      <span>{lvl.toUpperCase()}</span>
                      <span style={{ color: 'var(--muted)' }}>{levelCounts[lvl]}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="pane">
                <div className="pane-head" style={{ gap: 8 }}>
                  <div className="row" style={{ flex: 1 }}>
                    <Search size={13} />
                    <input
                      className="search-bar"
                      placeholder="Search log messages or services..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                    />
                  </div>
                  <span>{filteredLogs.length} rows</span>
                </div>
                <div className="pane-body" style={{ padding: 0 }}>
                  <table className="log-table">
                    <thead>
                      <tr>
                        <th>Time</th>
                        <th>Level</th>
                        <th>Service</th>
                        <th>Message</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredLogs.map((log) => (
                        <tr
                          key={log._id}
                          className={`clickable ${selectedLog?._id === log._id ? 'selected' : ''}`}
                          onClick={() => setSelectedLog(log)}
                        >
                          <td style={{ color: 'var(--muted)' }}>
                            {new Date(log.timestamp || log.createdAt).toLocaleTimeString()}
                          </td>
                          <td>
                            <span className={`badge badge-${log.level}`}>{log.level}</span>
                          </td>
                          <td>{log.service?.name || '—'}</td>
                          <td>{log.message}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="pane">
                <div className="pane-head">
                  <span>JSON Inspector</span>
                  {selectedLog && (
                    <X
                      size={14}
                      style={{ cursor: 'pointer' }}
                      onClick={() => setSelectedLog(null)}
                    />
                  )}
                </div>
                <div className="pane-body">
                  {selectedLog ? (
                    <pre className="json-view">{JSON.stringify(selectedLog, null, 2)}</pre>
                  ) : (
                    <div style={{ color: 'var(--muted)' }}>Click any log row to inspect JSON.</div>
                  )}
                </div>
              </div>
            </div>
          )}

          {tab === 'incidents' && (
            <div className="incident-split">
              <div className="panel">
                <div className="stat-label" style={{ marginBottom: 10 }}>
                  Incident Queue ({incidents.length})
                </div>
                {incidents.map((inc) => (
                  <div
                    key={inc._id}
                    className={`inc-card ${selectedIncident?._id === inc._id ? 'selected' : ''}`}
                    onClick={() => setSelectedIncident(inc)}
                  >
                    <div className="row" style={{ justifyContent: 'space-between', marginBottom: 6 }}>
                      <span className={`badge badge-${inc.severity}`}>{inc.severity}</span>
                      <span className={`badge badge-${inc.status}`}>{inc.status}</span>
                    </div>
                    <div style={{ fontWeight: 600 }}>{inc.title}</div>
                    <div style={{ color: 'var(--muted)', fontSize: 11, marginTop: 4 }}>
                      {inc.service?.name || '—'} · {inc.occurrences} occurrences
                    </div>
                  </div>
                ))}
              </div>

              <div className="panel">
                {selectedIncident ? (
                  <>
                    <div className="row" style={{ marginBottom: 10 }}>
                      <span className={`badge badge-${selectedIncident.severity}`}>
                        {selectedIncident.severity}
                      </span>
                      <span className={`badge badge-${selectedIncident.status}`}>
                        {selectedIncident.status}
                      </span>
                      <span style={{ color: 'var(--muted)', fontSize: 12 }}>
                        {selectedIncident.service?.name}
                      </span>
                    </div>
                    <h2 style={{ fontSize: 20, marginBottom: 14 }}>{selectedIncident.title}</h2>
                    <div className="row" style={{ marginBottom: 18 }}>
                      {selectedIncident.status !== 'acknowledged' && (
                        <button
                          className="btn"
                          onClick={() => handleIncidentStatus(selectedIncident._id, 'acknowledged')}
                        >
                          Acknowledge
                        </button>
                      )}
                      {selectedIncident.status !== 'resolved' && (
                        <button
                          className="btn btn-primary"
                          onClick={() => handleIncidentStatus(selectedIncident._id, 'resolved')}
                        >
                          Resolve Incident
                        </button>
                      )}
                    </div>
                    <div className="stats-row" style={{ gridTemplateColumns: 'repeat(3, 1fr)' }}>
                      <div className="panel" style={{ background: 'var(--bg)' }}>
                        <div className="stat-label">Occurrences</div>
                        <div className="stat-num">{selectedIncident.occurrences}</div>
                      </div>
                      <div className="panel" style={{ background: 'var(--bg)' }}>
                        <div className="stat-label">Fingerprint</div>
                        <div style={{ fontFamily: 'var(--mono)', marginTop: 10 }}>
                          {selectedIncident.fingerprint}
                        </div>
                      </div>
                      <div className="panel" style={{ background: 'var(--bg)' }}>
                        <div className="stat-label">Last Seen</div>
                        <div style={{ marginTop: 10, fontSize: 12 }}>
                          {new Date(selectedIncident.lastSeenAt).toLocaleString()}
                        </div>
                      </div>
                    </div>
                  </>
                ) : (
                  <div style={{ color: 'var(--muted)' }}>Select an incident to inspect.</div>
                )}
              </div>
            </div>
          )}

          {tab === 'services' && (
            <>
              <div className="panel" style={{ marginBottom: 14 }}>
                <div className="stat-label" style={{ marginBottom: 10 }}>
                  Register Service
                </div>
                <form onSubmit={handleCreateService} className="row">
                  <input
                    className="input"
                    style={{ flex: 2, minWidth: 200 }}
                    placeholder="Service name (e.g., Auth Service)"
                    value={newServiceName}
                    onChange={(e) => setNewServiceName(e.target.value)}
                  />
                  <select
                    className="select"
                    style={{ flex: 1, minWidth: 140 }}
                    value={newServiceEnv}
                    onChange={(e) => setNewServiceEnv(e.target.value)}
                  >
                    <option value="production">production</option>
                    <option value="staging">staging</option>
                    <option value="development">development</option>
                  </select>
                  <button className="btn btn-primary" type="submit">
                    <Plus size={14} /> Create Service
                  </button>
                </form>
                {createdApiKey && (
                  <div className="key-box">
                    <strong>One-time API Key (save now):</strong> {createdApiKey}
                  </div>
                )}
              </div>

              <div className="panel">
                <table className="log-table">
                  <thead>
                    <tr>
                      <th>Name</th>
                      <th>Environment</th>
                      <th>Key Prefix</th>
                      <th>Status</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {services.map((s) => (
                      <tr key={s._id}>
                        <td>{s.name}</td>
                        <td>{s.environment}</td>
                        <td>{s.apiKeyPrefix}...</td>
                        <td>
                          <span className={`badge badge-${s.status}`}>{s.status}</span>
                        </td>
                        <td>
                          <div className="row">
                            <button
                              className="btn btn-sm"
                              onClick={() => handleRotateKey(s._id, s.name)}
                            >
                              Rotate Key
                            </button>
                            <button
                              className="btn btn-sm"
                              style={{ color: 'var(--danger)' }}
                              onClick={() => handleDeleteService(s._id, s.name)}
                            >
                              Delete
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </main>
      </div>
    </div>
  );
}
