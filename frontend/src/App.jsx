import { useEffect, useMemo, useState } from 'react';
import api from './api';

const initialForms = {
  user: { name: '', email: '', password: '' },
  profile: { user_id: '', age: '', address: '', phone: '', gender: '', occupation: '' },
  tag: { name: '' },
  transaction: { user_id: '', tag_id: '', amount: '', type: 'expense', date: '' },
};

const endpointConfig = {
  users: { label: 'Usuarios', singular: 'usuario', path: '/api/users' },
  profiles: { label: 'Perfis', singular: 'perfil', path: '/api/profiles' },
  tags: { label: 'Tags', singular: 'tag', path: '/api/tags' },
  transactions: { label: 'Transacoes', singular: 'transacao', path: '/api/transactions' },
};

const pages = [
  { id: 'overview', label: 'Visão geral' },
  { id: 'users', label: 'Usuários' },
  { id: 'profiles', label: 'Perfis' },
  { id: 'tags', label: 'Tags' },
  { id: 'transactions', label: 'Transações' },
];

function App() {
  const [activePage, setActivePage] = useState('overview');
  const [users, setUsers] = useState([]);
  const [profiles, setProfiles] = useState([]);
  const [tags, setTags] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [forms, setForms] = useState(initialForms);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const totals = useMemo(() => {
    return transactions.reduce(
      (acc, item) => {
        const amount = Number(item.amount) || 0;
        if (item.type === 'income') {
          acc.income += amount;
        } else {
          acc.expense += amount;
        }
        acc.balance = acc.income - acc.expense;
        return acc;
      },
      { income: 0, expense: 0, balance: 0 },
    );
  }, [transactions]);

  useEffect(() => {
    const hashPage = window.location.hash.replace('#', '');
    if (pages.some((page) => page.id === hashPage)) {
      setActivePage(hashPage);
    }
  }, []);

  useEffect(() => {
    window.location.hash = activePage;
  }, [activePage]);

  async function loadData() {
    setLoading(true);
    setError('');

    try {
      const [usersResponse, profilesResponse, tagsResponse, transactionsResponse] = await Promise.all([
        api.get(endpointConfig.users.path),
        api.get(endpointConfig.profiles.path),
        api.get(endpointConfig.tags.path),
        api.get(endpointConfig.transactions.path),
      ]);

      setUsers(usersResponse.data);
      setProfiles(profilesResponse.data);
      setTags(tagsResponse.data);
      setTransactions(transactionsResponse.data);
    } catch (requestError) {
      setError(extractError(requestError));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  function handleChange(section, field, value) {
    setForms((current) => ({
      ...current,
      [section]: {
        ...current[section],
        [field]: value,
      },
    }));
  }

  async function handleSubmit(section, path, payload) {
    setError('');
    setMessage('');

    try {
      await api.post(path, payload);
      setForms((current) => ({ ...current, [section]: initialForms[section] }));
      setMessage('Registro criado com sucesso.');
      await loadData();
    } catch (requestError) {
      setError(extractError(requestError));
    }
  }

  async function handleDelete(path, id) {
    setError('');
    setMessage('');

    try {
      await api.delete(`${path}/${id}`);
      setMessage('Registro removido com sucesso.');
      await loadData();
    } catch (requestError) {
      setError(extractError(requestError));
    }
  }

  const moduleStats = [
    { title: 'Usuarios', value: users.length, detail: 'cadastros ativos' },
    { title: 'Perfis', value: profiles.length, detail: 'perfis completos' },
    { title: 'Tags', value: tags.length, detail: 'categorias criadas' },
    { title: 'Saldo', value: formatCurrency(totals.balance), detail: 'resultado atual', highlight: true },
  ];

  return (
    <div className="app-shell">
      <div className="aurora aurora-left" />
      <div className="aurora aurora-right" />

      <main className="layout">
        <section className="hero card">
          <div>
            <p className="eyebrow">ContaCerta</p>
            <h1>O Sistema que se adequa a sua vida financeira!</h1>
            <p className="lead">
              Tenha controle de todas as suas despesas sob o seu controle com o Conta Certa.
            </p>
          </div>

        </section>

        <nav className="topbar card" aria-label="Navegação principal">
          <div className="brand-lockup">
            <strong>Módulos</strong>
            <span>{loading ? 'Sincronizando dados...' : 'Navegue pelas áreas do sistema'}</span>
          </div>

          <div className="topbar-links">
            {pages.map((page) => (
              <button
                key={page.id}
                type="button"
                className={`topbar-link ${activePage === page.id ? 'topbar-link-active' : ''}`}
                onClick={() => setActivePage(page.id)}
              >
                {page.label}
              </button>
            ))}
          </div>
        </nav>

        {(error || message) && (
          <section className={`feedback card ${error ? 'feedback-error' : 'feedback-success'}`}>
            {error || message}
          </section>
        )}

        {activePage === 'overview' ? (
          <OverviewPage
            stats={moduleStats}
            totals={totals}
            users={users}
            tags={tags}
            transactions={transactions}
            onNavigate={setActivePage}
          />
        ) : null}

        {activePage === 'users' ? (
          <ModulePage
            pageTitle="Usuários"
            pageDescription="Cadastre acessos principais e consulte os usuários já registrados."
            loading={loading}
            form={
              <FormCard
                title="Novo usuário"
                subtitle="Cria o acesso principal"
                onSubmit={(event) => {
                  event.preventDefault();
                  handleSubmit('user', endpointConfig.users.path, forms.user);
                }}
              >
                <input value={forms.user.name} onChange={(e) => handleChange('user', 'name', e.target.value)} placeholder="Nome" required />
                <input value={forms.user.email} onChange={(e) => handleChange('user', 'email', e.target.value)} placeholder="E-mail" type="email" />
                <input value={forms.user.password} onChange={(e) => handleChange('user', 'password', e.target.value)} placeholder="Senha" type="password" required />
              </FormCard>
            }
            list={
              <DataCard title="Lista de usuários" loading={loading}>
                {users.map((user) => (
                  <DataRow
                    key={user._id}
                    title={user.name}
                    description={`${user.email || 'Sem e-mail'} | ID ${user._id}`}
                    action={() => handleDelete(endpointConfig.users.path, user._id)}
                  />
                ))}
              </DataCard>
            }
          />
        ) : null}

        {activePage === 'profiles' ? (
          <ModulePage
            pageTitle="Perfis"
            pageDescription="Complete os dados complementares de cada usuário em uma tela dedicada."
            loading={loading}
            form={
              <FormCard
                title="Novo perfil"
                subtitle="Complementa os dados do usuário"
                onSubmit={(event) => {
                  event.preventDefault();
                  handleSubmit('profile', endpointConfig.profiles.path, forms.profile);
                }}
              >
                <select value={forms.profile.user_id} onChange={(e) => handleChange('profile', 'user_id', e.target.value)} required>
                  <option value="">Selecione um usuario</option>
                  {users.map((user) => (
                    <option key={user._id} value={user._id}>
                      {user.name}
                    </option>
                  ))}
                </select>
                <input value={forms.profile.age} onChange={(e) => handleChange('profile', 'age', e.target.value)} placeholder="Idade" required />
                <input value={forms.profile.address} onChange={(e) => handleChange('profile', 'address', e.target.value)} placeholder="Endereco" />
                <input value={forms.profile.phone} onChange={(e) => handleChange('profile', 'phone', e.target.value)} placeholder="Telefone" />
                <input value={forms.profile.gender} onChange={(e) => handleChange('profile', 'gender', e.target.value)} placeholder="Genero" />
                <input value={forms.profile.occupation} onChange={(e) => handleChange('profile', 'occupation', e.target.value)} placeholder="Profissao" />
              </FormCard>
            }
            list={
              <DataCard title="Lista de perfis" loading={loading}>
                {profiles.map((profile) => (
                  <DataRow
                    key={profile._id}
                    title={profile.user_id?.name || profile.user_id}
                    description={`${profile.occupation || 'Sem profissão'} | ${profile.age} anos`}
                    meta={profile.phone || profile.address || ''}
                    action={() => handleDelete(endpointConfig.profiles.path, profile._id)}
                  />
                ))}
              </DataCard>
            }
          />
        ) : null}

        {activePage === 'tags' ? (
          <ModulePage
            pageTitle="Tags"
            pageDescription="Gerencie as categorias usadas para organizar as suas movimentações."
            loading={loading}
            form={
              <FormCard
                title="Nova tag"
                subtitle="Organiza transações"
                onSubmit={(event) => {
                  event.preventDefault();
                  handleSubmit('tag', endpointConfig.tags.path, forms.tag);
                }}
              >
                <input value={forms.tag.name} onChange={(e) => handleChange('tag', 'name', e.target.value)} placeholder="Ex: Alimentacao" required />
              </FormCard>
            }
            list={
              <DataCard title="Lista de tags" loading={loading}>
                {tags.map((tag) => (
                  <DataRow
                    key={tag._id}
                    title={tag.name}
                    description={`ID ${tag._id}`}
                    action={() => handleDelete(endpointConfig.tags.path, tag._id)}
                  />
                ))}
              </DataCard>
            }
          />
        ) : null}

        {activePage === 'transactions' ? (
          <ModulePage
            pageTitle="Transações"
            pageDescription="Concentre entradas e saidas em uma pagina propria, com cadastro e historico no mesmo lugar."
            loading={loading}
            form={
              <FormCard
                title="Nova transação"
                subtitle="Registra entradas e saidas"
                onSubmit={(event) => {
                  event.preventDefault();
                  handleSubmit('transaction', endpointConfig.transactions.path, {
                    ...forms.transaction,
                    amount: Number(forms.transaction.amount),
                    date: forms.transaction.date || undefined,
                  });
                }}
              >
                <select value={forms.transaction.user_id} onChange={(e) => handleChange('transaction', 'user_id', e.target.value)} required>
                  <option value="">Selecione um usuario</option>
                  {users.map((user) => (
                    <option key={user._id} value={user._id}>
                      {user.name}
                    </option>
                  ))}
                </select>
                <select value={forms.transaction.tag_id} onChange={(e) => handleChange('transaction', 'tag_id', e.target.value)} required>
                  <option value="">Selecione uma tag</option>
                  {tags.map((tag) => (
                    <option key={tag._id} value={tag._id}>
                      {tag.name}
                    </option>
                  ))}
                </select>
                <input value={forms.transaction.amount} onChange={(e) => handleChange('transaction', 'amount', e.target.value)} placeholder="Valor" type="number" min="0" step="0.01" required />
                <select value={forms.transaction.type} onChange={(e) => handleChange('transaction', 'type', e.target.value)} required>
                  <option value="expense">Saida</option>
                  <option value="income">Entrada</option>
                </select>
                <input value={forms.transaction.date} onChange={(e) => handleChange('transaction', 'date', e.target.value)} type="date" />
              </FormCard>
            }
            list={
              <DataCard title="Historico de transações" loading={loading}>
                {transactions.map((transaction) => (
                  <DataRow
                    key={transaction._id}
                    title={`${transaction.type === 'income' ? 'Entrada' : 'Saida'} | ${formatCurrency(transaction.amount)}`}
                    description={`${transaction.user_id?.name || transaction.user_id} | ${transaction.tag_id?.name || transaction.tag_id}`}
                    meta={transaction.date ? new Date(transaction.date).toLocaleDateString('pt-BR') : ''}
                    action={() => handleDelete(endpointConfig.transactions.path, transaction._id)}
                  />
                ))}
              </DataCard>
            }
          />
        ) : null}
      </main>
    </div>
  );
}

function OverviewPage({ stats, totals, users, tags, transactions, onNavigate }) {
  return (
    <section className="page-stack">
      <section className="summary-grid">
        {stats.map((item) => (
          <MetricCard key={item.title} title={item.title} value={item.value} detail={item.detail} highlight={item.highlight} />
        ))}
      </section>

      <section className="overview-grid">
        <article className="card spotlight-card">
          <p className="eyebrow">Resumo</p>
          <h2>Controle rápido das areas principais</h2>
          <p className="lead">
            Use a topbar para abrir uma pagina dedicada por módulo.
          </p>
          <div className="quick-actions">
            <button type="button" onClick={() => onNavigate('users')}>Ir para usuários</button>
            <button type="button" onClick={() => onNavigate('transactions')} className="ghost-button">
              Ir para transações
            </button>
          </div>
        </article>

        <article className="card breakdown-card">
          <div className="breakdown-row">
            <span>Entradas</span>
            <strong>{formatCurrency(totals.income)}</strong>
          </div>
          <div className="breakdown-row">
            <span>Saidas</span>
            <strong>{formatCurrency(totals.expense)}</strong>
          </div>
          <div className="breakdown-row">
            <span>Usuários cadastrados</span>
            <strong>{users.length}</strong>
          </div>
          <div className="breakdown-row">
            <span>Tags disponiveis</span>
            <strong>{tags.length}</strong>
          </div>
          <div className="breakdown-row">
            <span>Transações registradas</span>
            <strong>{transactions.length}</strong>
          </div>
        </article>
      </section>
    </section>
  );
}

function ModulePage({ pageTitle, pageDescription, form, list }) {
  return (
    <section className="page-stack">
      <section className="page-header card">
        <div>
          <p className="eyebrow">Modulo</p>
          <h2>{pageTitle}</h2>
        </div>
        <p className="lead">{pageDescription}</p>
      </section>

      <section className="module-grid">
        {form}
        {list}
      </section>
    </section>
  );
}

function MetricCard({ title, value, detail, highlight = false }) {
  return (
    <article className={`metric-card card ${highlight ? 'metric-highlight' : ''}`}>
      <span>{title}</span>
      <strong>{value}</strong>
      <small>{detail}</small>
    </article>
  );
}

function FormCard({ title, subtitle, children, onSubmit }) {
  return (
    <form className="card form-card" onSubmit={onSubmit}>
      <div>
        <h2>{title}</h2>
        <p>{subtitle}</p>
      </div>
      <div className="form-fields">{children}</div>
      <button type="submit">Salvar</button>
    </form>
  );
}

function DataCard({ title, loading, children }) {
  return (
    <article className="card data-card">
      <div className="data-card-header">
        <h2>{title}</h2>
        <span>{loading ? 'Atualizando...' : 'Sincronizado'}</span>
      </div>
      <div className="data-list">
        {children.length > 0 ? children : <p className="empty-state">Nenhum registro encontrado.</p>}
      </div>
    </article>
  );
}

function DataRow({ title, description, meta, action }) {
  return (
    <div className="data-row">
      <div>
        <strong>{title}</strong>
        <p>{description}</p>
        {meta ? <small>{meta}</small> : null}
      </div>
      <button type="button" className="ghost-button" onClick={action}>
        Excluir
      </button>
    </div>
  );
}

function extractError(error) {
  return error.response?.data?.message || error.message || 'Erro inesperado ao comunicar com a API.';
}

function formatCurrency(value) {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(Number(value) || 0);
}

export default App;
