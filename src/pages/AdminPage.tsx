import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import {
  Activity, ArrowUpRight, Building2, CheckCircle2, ChevronLeft, ChevronRight,
  Clock3, Filter, Globe2, LayoutDashboard, LoaderCircle, LogOut, MessageSquareText,
  PackageCheck, Phone, RefreshCw, Search, Send, ShieldAlert, Users, X
} from "lucide-react";
import { Link } from "react-router-dom";
import { authClient } from "../auth/auth-client";
import "../styles/admin.css";

type LeadStatus = "new" | "in_progress" | "waiting" | "completed" | "rejected";
type Lead = {
  id: string;
  name: string;
  phone: string;
  company: string;
  country: string;
  product_type: string;
  volume: string;
  marketplace: string;
  telegram: string;
  status: LeadStatus;
  notes: string;
  notification_status: string;
  created_at: string;
  updated_at: string;
};
type Stats = Record<LeadStatus, number> & { total: number };
type ApiResult = {
  ok?: boolean;
  code?: string;
  stats?: Stats;
  leads?: Lead[];
  total?: number;
  lead?: Lead;
};
type FilterStatus = "all" | LeadStatus;

const emptyStats: Stats = { total: 0, new: 0, in_progress: 0, waiting: 0, completed: 0, rejected: 0 };
const statusLabels: Record<LeadStatus, string> = {
  new: "Новая",
  in_progress: "В работе",
  waiting: "Ожидает ответа",
  completed: "Завершена",
  rejected: "Отклонена"
};
const statusOptions: FilterStatus[] = ["all", "new", "in_progress", "waiting", "completed", "rejected"];

function formatDate(value: string): string {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "—"
    : new Intl.DateTimeFormat("ru-RU", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", timeZone: "Europe/Moscow" }).format(date);
}

function leadNumber(id: string): string {
  return `MJL-${id.padStart(5, "0")}`;
}

export function AdminPage() {
  const { data: session } = authClient.useSession();
  const [leads, setLeads] = useState<Lead[]>([]);
  const [stats, setStats] = useState<Stats>(emptyStats);
  const [filter, setFilter] = useState<FilterStatus>("all");
  const [offset, setOffset] = useState(0);
  const [total, setTotal] = useState(0);
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<Lead | null>(null);
  const [note, setNote] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [forbidden, setForbidden] = useState(false);
  const pageSize = 10;

  const load = useCallback(async (nextOffset = offset, nextFilter = filter) => {
    setLoading(true);
    setError("");
    try {
      const params = new URLSearchParams({ status: nextFilter, offset: String(nextOffset) });
      const response = await fetch(`/api/admin?${params.toString()}`, { credentials: "include", cache: "no-store" });
      const result = await response.json() as ApiResult;
      if (response.status === 403 || result.code === "admin_access_required") {
        setForbidden(true);
        setLeads([]);
        return;
      }
      if (!response.ok || !result.ok) throw new Error(result.code || "load_failed");
      setForbidden(false);
      setLeads(result.leads ?? []);
      setStats(result.stats ?? emptyStats);
      setTotal(result.total ?? 0);
      setSelected((current) => current ? (result.leads ?? []).find((item) => item.id === current.id) ?? current : null);
    } catch {
      setError("Не удалось загрузить данные. Проверьте подключение и повторите попытку.");
    } finally {
      setLoading(false);
    }
  }, [filter, offset]);

  useEffect(() => { void load(offset, filter); }, [load, offset, filter]);

  const filteredLeads = useMemo(() => {
    const query = search.trim().toLocaleLowerCase("ru-RU");
    if (!query) return leads;
    return leads.filter((lead) =>
      [lead.name, lead.company, lead.phone, lead.country, leadNumber(lead.id)]
        .some((value) => value.toLocaleLowerCase("ru-RU").includes(query))
    );
  }, [leads, search]);

  function changeFilter(next: FilterStatus) {
    setFilter(next);
    setOffset(0);
    setSelected(null);
  }

  async function changeStatus(lead: Lead, status: LeadStatus) {
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/admin", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "status", leadId: lead.id, status })
      });
      const result = await response.json() as ApiResult;
      if (!response.ok || !result.ok) throw new Error(result.code || "update_failed");
      if (result.lead) setSelected(result.lead);
      await load(offset, filter);
    } catch {
      setError("Не удалось изменить статус заявки.");
    } finally {
      setBusy(false);
    }
  }

  async function addNote(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selected || !note.trim()) return;
    setBusy(true);
    try {
      const response = await fetch("/api/admin", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "note", leadId: selected.id, note: note.trim() })
      });
      const result = await response.json() as ApiResult;
      if (!response.ok || !result.ok || !result.lead) throw new Error("note_failed");
      setSelected(result.lead);
      setNote("");
      await load(offset, filter);
    } catch {
      setError("Не удалось сохранить заметку.");
    } finally {
      setBusy(false);
    }
  }

  async function signOut() {
    await authClient.signOut();
    window.location.assign("/login");
  }

  if (forbidden) {
    return (
      <main className="admin-gate">
        <div className="admin-gate-card">
          <div className="admin-gate-icon"><ShieldAlert size={28}/></div>
          <span className="admin-eyebrow">MJL FULFILLMENT · SECURITY</span>
          <h1>Нет доступа к панели</h1>
          <p>Эта учётная запись не назначена администратором. Войдите через подтверждённый Google-аккаунт администратора или Telegram @mehrvar_01.</p>
          <div className="admin-gate-actions"><button className="admin-button admin-button-primary" type="button" onClick={signOut}>Сменить аккаунт <ArrowUpRight size={16}/></button><Link className="admin-back-link" to="/">Вернуться на сайт</Link></div>
        </div>
      </main>
    );
  }

  return (
    <main className="admin-shell">
      <aside className="admin-sidebar">
        <Link to="/" className="admin-brand"><span className="admin-brand-mark">M</span><span><b>MJL</b><small>FULFILLMENT</small></span></Link>
        <div className="admin-side-label">WORKSPACE</div>
        <nav className="admin-side-nav" aria-label="Административная навигация">
          <a className="is-active" href="#overview"><LayoutDashboard size={17}/> Обзор</a>
          <a href="#leads"><Users size={17}/> Заявки <span>{stats.new}</span></a>
          <Link className="is-muted" to="/admin/operations?section=customers"><Building2 size={17}/> Клиенты</Link>
          <Link className="is-muted" to="/admin/operations?section=shipments"><PackageCheck size={17}/> Операции</Link>
          <Link className="is-muted" to="/admin/operations?section=content"><Globe2 size={17}/> Сайт и контент</Link>
          <Link className="is-muted" to="/admin/site-content"><Globe2 size={17}/> Редактор страниц</Link>
        </nav>
        <div className="admin-sidebar-bottom">
          <div className="admin-sidebar-status"><i/> CRM подключена</div>
          <button type="button" onClick={signOut}><LogOut size={16}/> Выйти</button>
        </div>
      </aside>

      <section className="admin-main">
        <header className="admin-topbar">
          <div><span className="admin-breadcrumb">MJL / ADMIN</span><h1>Панель управления</h1></div>
          <div className="admin-top-actions"><span className="admin-live"><i/> Система активна</span><div className="admin-avatar">{(session?.user?.name || "M").slice(0,1).toUpperCase()}</div></div>
        </header>

        <div className="admin-content" id="overview">
          <div className="admin-welcome"><div><span className="admin-eyebrow">BUSINESS OVERVIEW</span><h2>Добро пожаловать в MJL CRM</h2><p>Управляйте входящими обращениями и контролируйте работу с клиентами.</p></div><button className="admin-button admin-button-ghost" type="button" onClick={() => void load(offset, filter)} disabled={loading}><RefreshCw size={16} className={loading ? "admin-spin" : ""}/> Обновить данные</button></div>

          {error && <div className="admin-alert" role="alert">{error}</div>}

          <div className="admin-stats-grid">
            <article className="admin-stat-card admin-stat-primary"><div className="admin-stat-top"><span>Всего заявок</span><Activity size={18}/></div><strong>{stats.total}</strong><small>Все обращения из сайта</small></article>
            <article className="admin-stat-card"><div className="admin-stat-top"><span>Новые</span><MessageSquareText size={18}/></div><strong>{stats.new}</strong><small>Требуют первого ответа</small></article>
            <article className="admin-stat-card"><div className="admin-stat-top"><span>В работе</span><Clock3 size={18}/></div><strong>{stats.in_progress}</strong><small>Обрабатываются менеджером</small></article>
            <article className="admin-stat-card"><div className="admin-stat-top"><span>Завершено</span><CheckCircle2 size={18}/></div><strong>{stats.completed}</strong><small>Успешно обработанные</small></article>
          </div>

          <section className="admin-leads-panel" id="leads">
            <div className="admin-panel-heading"><div><span className="admin-eyebrow">LEAD MANAGEMENT</span><h2>Заявки клиентов</h2><p>Данные поступают из формы сайта и сохраняются в Neon CRM.</p></div><div className="admin-total-pill">{total} записей</div></div>
            <div className="admin-toolbar">
              <label className="admin-search"><Search size={17}/><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Поиск по имени, компании, телефону…"/></label>
              <label className="admin-filter"><Filter size={16}/><select value={filter} onChange={(event) => changeFilter(event.target.value as FilterStatus)}>{statusOptions.map((item) => <option key={item} value={item}>{item === "all" ? "Все статусы" : statusLabels[item]}</option>)}</select></label>
            </div>
            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead><tr><th>Заявка</th><th>Клиент</th><th>Маркетплейс</th><th>Объём</th><th>Дата</th><th>Статус</th><th/></tr></thead>
                <tbody>
                  {loading ? <tr><td colSpan={7} className="admin-empty"><LoaderCircle className="admin-spin" size={22}/>Загружаем заявки…</td></tr>
                    : filteredLeads.length === 0 ? <tr><td colSpan={7} className="admin-empty">Заявок по выбранным условиям пока нет.</td></tr>
                    : filteredLeads.map((lead) => <tr key={lead.id} className={selected?.id === lead.id ? "is-selected" : ""} onClick={() => setSelected(lead)}>
                      <td><b>{leadNumber(lead.id)}</b><small>{lead.country || "—"}</small></td>
                      <td><b>{lead.name}</b><small>{lead.company || lead.phone}</small></td>
                      <td>{lead.marketplace === "both" ? "WB + Ozon" : lead.marketplace === "wildberries" ? "Wildberries" : lead.marketplace === "ozon" ? "Ozon" : lead.marketplace || "—"}</td>
                      <td>{lead.volume || "—"}</td>
                      <td>{formatDate(lead.created_at)}</td>
                      <td><span className={`admin-status status-${lead.status}`}>{statusLabels[lead.status]}</span></td>
                      <td><button className="admin-open-row" type="button" aria-label={`Открыть ${leadNumber(lead.id)}`} onClick={(event) => { event.stopPropagation(); setSelected(lead); }}><ArrowUpRight size={17}/></button></td>
                    </tr>)}
                </tbody>
              </table>
            </div>
            <div className="admin-table-footer"><span>Показано {filteredLeads.length} из {total}</span><div><button type="button" disabled={offset === 0 || loading} onClick={() => setOffset((current) => Math.max(0, current - pageSize))}><ChevronLeft size={17}/> Назад</button><button type="button" disabled={offset + pageSize >= total || loading} onClick={() => setOffset((current) => current + pageSize)}>Далее <ChevronRight size={17}/></button></div></div>
          </section>
          <footer className="admin-footer"><span>© {new Date().getFullYear()} MJL Fulfillment · Internal workspace</span><span>Защищённое соединение <ShieldAlert size={13}/></span></footer>
        </div>
      </section>

      {selected && <div className="admin-drawer-backdrop" onClick={() => setSelected(null)}><aside className="admin-drawer" onClick={(event) => event.stopPropagation()} aria-label="Детали заявки">
        <div className="admin-drawer-head"><div><span className="admin-eyebrow">REQUEST DETAILS</span><h2>{leadNumber(selected.id)}</h2></div><button type="button" onClick={() => setSelected(null)} aria-label="Закрыть"><X size={20}/></button></div>
        <div className="admin-drawer-client"><div className="admin-client-avatar">{selected.name.slice(0,1).toUpperCase()}</div><div><b>{selected.name}</b><span>{selected.company || "Компания не указана"}</span></div></div>
        <div className="admin-detail-list">
          <div><Phone size={16}/><span>Телефон</span><a href={`tel:${selected.phone}`}>{selected.phone}</a></div>
          <div><Globe2 size={16}/><span>Страна</span><b>{selected.country || "—"}</b></div>
          <div><PackageCheck size={16}/><span>Товар</span><b>{selected.product_type || "—"}</b></div>
          <div><Users size={16}/><span>Объём</span><b>{selected.volume || "—"}</b></div>
          <div><MessageSquareText size={16}/><span>Telegram</span><b>{selected.telegram || "—"}</b></div>
          <div><Clock3 size={16}/><span>Создана</span><b>{formatDate(selected.created_at)}</b></div>
        </div>
        <div className="admin-drawer-section"><label htmlFor="lead-status">Статус заявки</label><select id="lead-status" value={selected.status} disabled={busy} onChange={(event) => void changeStatus(selected, event.target.value as LeadStatus)}>{statusesForSelect.map((item) => <option key={item} value={item}>{statusLabels[item]}</option>)}</select></div>
        <div className="admin-drawer-section"><label>История / заметки</label><div className="admin-notes">{selected.notes || "Заметок пока нет."}</div><form className="admin-note-form" onSubmit={addNote}><textarea value={note} onChange={(event) => setNote(event.target.value)} maxLength={1000} placeholder="Добавить внутреннюю заметку…"/><button className="admin-button admin-button-primary" type="submit" disabled={busy || !note.trim()}><Send size={15}/> Сохранить заметку</button></form></div>
      </aside></div>}
    </main>
  );
}

const statusesForSelect: LeadStatus[] = ["new", "in_progress", "waiting", "completed", "rejected"];
