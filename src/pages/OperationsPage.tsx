import { useCallback, useEffect, useState, type FormEvent } from "react";
import { ArrowLeft, FileText, Globe2, LoaderCircle, PackageCheck, Plus, RefreshCw, Save, Users, Wallet } from "lucide-react";
import { Link } from "react-router-dom";
import "../styles/workspace.css";

type Tab = "customers" | "shipments" | "invoices" | "content";
type Customer = { user_id: string; contact_name: string; company_name: string; inn: string; phone: string; telegram: string; marketplaces: string[]; fulfillment_model: string };
type Shipment = { id: string; customer_user_id: string; reference: string; title: string; marketplace: string; fulfillment_model: string; items_count: number; status: string; tracking_code: string; contact_name?: string; company_name?: string; phone?: string };
type Invoice = { id: string; customer_user_id: string; invoice_number: string; description: string; amount: string; currency: string; status: string; due_date: string | null; contact_name?: string; company_name?: string };
type ContentPage = { id: string; slug: string; title: string; description: string; body: string; seo_title: string; seo_description: string; published: boolean };
type Api = { ok?: boolean; code?: string; items?: unknown[]; total?: number; overview?: Record<string, { total?: number; new?: number; active?: number; paid?: string; sent?: number }>; shipment?: Shipment; invoice?: Invoice; page?: ContentPage };

const tabs: { id: Tab; label: string; icon: typeof Users }[] = [
  { id: "customers", label: "Клиенты", icon: Users },
  { id: "shipments", label: "Отправления", icon: PackageCheck },
  { id: "invoices", label: "Счета", icon: Wallet },
  { id: "content", label: "Контент", icon: Globe2 }
];
const shipmentStatus: Record<string,string> = { created:"Создано", received:"Принято", processing:"В обработке", ready:"Готово", dispatched:"Отправлено", delivered:"Доставлено", cancelled:"Отменено" };
const invoiceStatus: Record<string,string> = { draft:"Черновик", sent:"Выставлен", paid:"Оплачен", overdue:"Просрочен", cancelled:"Отменён" };

export function OperationsPage() {
  const [tab,setTab] = useState<Tab>(() => { const section = new URLSearchParams(window.location.search).get("section"); return section === "shipments" || section === "invoices" || section === "content" ? section : "customers"; });
  const [items,setItems] = useState<unknown[]>([]);
  const [customers,setCustomers] = useState<Customer[]>([]);
  const [summary,setSummary] = useState<Record<string,{total?:number;new?:number;active?:number;paid?:string;sent?:number}>>({});
  const [loading,setLoading] = useState(true);
  const [busy,setBusy] = useState(false);
  const [error,setError] = useState("");
  const [success,setSuccess] = useState("");
  const [showForm,setShowForm] = useState(false);
  const [shipment,setShipment] = useState({ customerUserId:"", reference:"", title:"", marketplace:"wildberries", fulfillmentModel:"FBO", itemsCount:"0", trackingCode:"", notes:"" });
  const [invoice,setInvoice] = useState({ customerUserId:"", description:"", amount:"", currency:"RUB", dueDate:"" });
  const [content,setContent] = useState({ slug:"", title:"", description:"", body:"", seoTitle:"", seoDescription:"", published:false });

  const load = useCallback(async () => {
    setLoading(true); setError(""); setSuccess("");
    try {
      const [current, customerResponse, summaryResponse] = await Promise.all([
        fetch(`/api/admin-workspace?resource=${tab}`,{credentials:"include",cache:"no-store"}),
        tab === "customers" ? Promise.resolve(null) : fetch("/api/admin-workspace?resource=customers",{credentials:"include",cache:"no-store"}),
        fetch("/api/admin-workspace?resource=overview",{credentials:"include",cache:"no-store"})
      ]);
      const result = await current.json() as Api;
      const summaryResult = await summaryResponse.json() as Api;
      if (!current.ok || !result.ok) throw new Error(result.code || "load_failed");
      if (summaryResponse.ok && summaryResult.ok && summaryResult.overview) setSummary(summaryResult.overview);
      setItems(result.items || []);
      if (customerResponse) {
        const customersResult = await customerResponse.json() as Api;
        if (customerResponse.ok && customersResult.ok) setCustomers((customersResult.items || []) as Customer[]);
      } else setCustomers((result.items || []) as Customer[]);
    } catch { setError("Не удалось загрузить данные. Проверьте авторизацию и соединение."); }
    finally { setLoading(false); }
  },[tab]);

  useEffect(()=>{void load();},[load]);

  async function sendAction(payload: Record<string,unknown>) {
    setBusy(true); setError(""); setSuccess("");
    try {
      const response = await fetch("/api/admin-workspace",{method:"POST",credentials:"include",headers:{"Content-Type":"application/json"},body:JSON.stringify(payload)});
      const result = await response.json() as Api;
      if (!response.ok || !result.ok) throw new Error(result.code || "save_failed");
      setSuccess("Изменения сохранены.");
      setShowForm(false);
      await load();
    } catch (cause) {
      const code = cause instanceof Error ? cause.message : "";
      setError(code === "customer_not_found" ? "Клиент не найден. Сначала попросите его заполнить профиль." : "Не удалось сохранить данные. Проверьте поля и повторите попытку.");
    } finally { setBusy(false); }
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (tab==="shipments") return void sendAction({action:"create_shipment",...shipment,itemsCount:Number(shipment.itemsCount)});
    if (tab==="invoices") return void sendAction({action:"create_invoice",...invoice,amount:Number(invoice.amount)});
    if (tab==="content") return void sendAction({action:"save_content",...content});
  }

  async function updateShipment(row: Shipment, status: string) {
    await sendAction({action:"update_shipment",id:row.id,status,trackingCode:row.tracking_code,notes:""});
  }
  async function updateInvoice(row: Invoice, status: string) {
    await sendAction({action:"update_invoice",id:row.id,status});
  }

  return <main className="ops-page">
    <header className="ops-header"><Link to="/admin" className="ops-back"><ArrowLeft size={16}/> CRM и заявки</Link><div><span className="ops-kicker">MJL FULFILLMENT / OPERATIONS</span><h1>Управление бизнесом</h1><p>Клиенты, отправления, счета и контент сайта в едином рабочем пространстве.</p></div><button className="ops-refresh" type="button" onClick={()=>void load()} disabled={loading}><RefreshCw size={16}/> Обновить</button></header>
    <section className="ops-kpi-grid" aria-label="Сводка бизнеса"><article><span>Новые заявки</span><strong>{summary.leads?.new ?? "—"}</strong><small>Всего: {summary.leads?.total ?? "—"}</small></article><article><span>Клиенты</span><strong>{summary.customers?.total ?? "—"}</strong><small>Профили в системе</small></article><article><span>Активные отправления</span><strong>{summary.shipments?.active ?? "—"}</strong><small>Всего: {summary.shipments?.total ?? "—"}</small></article><article><span>Оплачено</span><strong>{summary.invoices?.paid ? Number(summary.invoices.paid).toLocaleString("ru-RU") : "0"} ₽</strong><small>Счетов: {summary.invoices?.total ?? "—"}</small></article></section>\n    <nav className="ops-tabs" aria-label="Разделы управления">{tabs.map(({id,label,icon:Icon})=><button type="button" key={id} className={tab===id?"is-active":""} onClick={()=>{setTab(id);setShowForm(false);}}><Icon size={17}/>{label}</button>)}</nav>
    <section className="ops-panel">
      <div className="ops-panel-heading"><div><span className="ops-kicker">WORKSPACE</span><h2>{tabs.find(x=>x.id===tab)?.label}</h2><p>{tab==="customers"?"Клиентские профили, контактные данные и модели работы.":tab==="shipments"?"Создание отправлений и контроль движения товара.":tab==="invoices"?"Выставление счетов и контроль оплат.":"Редактирование SEO-метаданных и текстового содержимого страниц."}</p></div>{tab!=="customers"&&<button className="ops-primary" type="button" onClick={()=>setShowForm(v=>!v)}><Plus size={16}/>{showForm?"Закрыть":"Добавить"}</button>}</div>
      {error&&<div className="ops-alert" role="alert">{error}</div>}{success&&<div className="ops-success" role="status">{success}</div>}
      {showForm&&<form className="ops-form" onSubmit={submit}>
        {tab==="shipments"&&<>
          <label>Клиент<select required value={shipment.customerUserId} onChange={e=>setShipment({...shipment,customerUserId:e.target.value})}><option value="">Выберите клиента</option>{customers.map(c=><option key={c.user_id} value={c.user_id}>{c.company_name||c.contact_name} · {c.phone}</option>)}</select></label>
          <label>Номер отправления<input required maxLength={50} value={shipment.reference} onChange={e=>setShipment({...shipment,reference:e.target.value.toUpperCase()})} placeholder="MJL-SHP-0001"/></label>
          <label className="ops-wide">Название / описание<input required maxLength={180} value={shipment.title} onChange={e=>setShipment({...shipment,title:e.target.value})} placeholder="Поставка WB · партия №1"/></label>
          <label>Маркетплейс<select value={shipment.marketplace} onChange={e=>setShipment({...shipment,marketplace:e.target.value})}><option value="wildberries">Wildberries</option><option value="ozon">Ozon</option><option value="both">WB + Ozon</option></select></label>
          <label>Модель<select value={shipment.fulfillmentModel} onChange={e=>setShipment({...shipment,fulfillmentModel:e.target.value})}><option>FBO</option><option>FBS</option></select></label>
          <label>Количество единиц<input required type="number" min="0" max="10000000" value={shipment.itemsCount} onChange={e=>setShipment({...shipment,itemsCount:e.target.value})}/></label>
          <label>Трек-номер<input maxLength={100} value={shipment.trackingCode} onChange={e=>setShipment({...shipment,trackingCode:e.target.value})}/></label>
          <label className="ops-wide">Заметка<input maxLength={1500} value={shipment.notes} onChange={e=>setShipment({...shipment,notes:e.target.value})}/></label>
        </>}
        {tab==="invoices"&&<>
          <label>Клиент<select required value={invoice.customerUserId} onChange={e=>setInvoice({...invoice,customerUserId:e.target.value})}><option value="">Выберите клиента</option>{customers.map(c=><option key={c.user_id} value={c.user_id}>{c.company_name||c.contact_name} · {c.phone}</option>)}</select></label>
          <label>Назначение счёта<input required maxLength={240} value={invoice.description} onChange={e=>setInvoice({...invoice,description:e.target.value})} placeholder="Услуги фулфилмента за декабрь"/></label>
          <label>Сумма<input required type="number" min="0.01" step="0.01" value={invoice.amount} onChange={e=>setInvoice({...invoice,amount:e.target.value})}/></label>
          <label>Валюта<select value={invoice.currency} onChange={e=>setInvoice({...invoice,currency:e.target.value})}><option>RUB</option><option>CNY</option><option>USD</option><option>EUR</option></select></label>
          <label>Срок оплаты<input type="date" value={invoice.dueDate} onChange={e=>setInvoice({...invoice,dueDate:e.target.value})}/></label>
        </>}
        {tab==="content"&&<>
          <label>URL-идентификатор<input required maxLength={80} value={content.slug} onChange={e=>setContent({...content,slug:e.target.value})} placeholder="services"/></label>
          <label>Заголовок<input required maxLength={180} value={content.title} onChange={e=>setContent({...content,title:e.target.value})}/></label>
          <label className="ops-wide">Краткое описание<input maxLength={500} value={content.description} onChange={e=>setContent({...content,description:e.target.value})}/></label>
          <label className="ops-wide">Содержимое<textarea rows={7} maxLength={20000} value={content.body} onChange={e=>setContent({...content,body:e.target.value})}/></label>
          <label>SEO Title<input maxLength={180} value={content.seoTitle} onChange={e=>setContent({...content,seoTitle:e.target.value})}/></label>
          <label>SEO Description<input maxLength={320} value={content.seoDescription} onChange={e=>setContent({...content,seoDescription:e.target.value})}/></label>
          <label className="ops-check"><input type="checkbox" checked={content.published} onChange={e=>setContent({...content,published:e.target.checked})}/> Опубликовать запись в CMS</label>
        </>}
        <div className="ops-wide"><button className="ops-primary" type="submit" disabled={busy}><Save size={16}/>{busy?"Сохранение…":"Сохранить"}</button></div>
      </form>}
      {loading?<div className="ops-empty"><LoaderCircle className="ops-spin"/>Загрузка данных…</div>:tab==="customers"?<div className="ops-table-wrap"><table className="ops-table"><thead><tr><th>Компания</th><th>Контакт</th><th>Телефон</th><th>ИНН</th><th>Маркетплейсы</th><th>Модель</th></tr></thead><tbody>{(items as Customer[]).map(c=><tr key={c.user_id}><td><b>{c.company_name||"Компания не указана"}</b><small>{c.user_id}</small></td><td>{c.contact_name||"—"}</td><td>{c.phone||"—"}</td><td>{c.inn||"—"}</td><td>{Array.isArray(c.marketplaces)?c.marketplaces.join(", "):"—"}</td><td>{c.fulfillment_model}</td></tr>)}</tbody></table>{items.length===0&&<div className="ops-empty">Клиентов пока нет. Клиент появится после заполнения личного кабинета.</div>}</div>
      :tab==="shipments"?<div className="ops-table-wrap"><table className="ops-table"><thead><tr><th>Отправление</th><th>Клиент</th><th>Товар / модель</th><th>Кол-во</th><th>Трек-номер</th><th>Статус</th></tr></thead><tbody>{(items as Shipment[]).map(row=><tr key={row.id}><td><b>{row.reference}</b><small>{row.title}</small></td><td>{row.company_name||row.contact_name||row.customer_user_id}</td><td>{row.marketplace} · {row.fulfillment_model}</td><td>{row.items_count}</td><td>{row.tracking_code||"—"}</td><td><select className="ops-status-select" value={row.status} onChange={e=>void updateShipment(row,e.target.value)}>{Object.entries(shipmentStatus).map(([v,l])=><option key={v} value={v}>{l}</option>)}</select></td></tr>)}</tbody></table>{items.length===0&&<div className="ops-empty">Отправлений пока нет.</div>}</div>
      :tab==="invoices"?<div className="ops-table-wrap"><table className="ops-table"><thead><tr><th>Счёт</th><th>Клиент</th><th>Назначение</th><th>Сумма</th><th>Срок</th><th>Статус</th></tr></thead><tbody>{(items as Invoice[]).map(row=><tr key={row.id}><td><b>{row.invoice_number}</b></td><td>{row.company_name||row.contact_name||row.customer_user_id}</td><td>{row.description}</td><td>{Number(row.amount).toLocaleString("ru-RU")} {row.currency}</td><td>{row.due_date||"—"}</td><td><select className="ops-status-select" value={row.status} onChange={e=>void updateInvoice(row,e.target.value)}>{Object.entries(invoiceStatus).map(([v,l])=><option key={v} value={v}>{l}</option>)}</select></td></tr>)}</tbody></table>{items.length===0&&<div className="ops-empty">Счетов пока нет.</div>}</div>
      :<div className="ops-table-wrap"><table className="ops-table"><thead><tr><th>Страница</th><th>SEO Title</th><th>Статус</th><th>Обновлено</th><th></th></tr></thead><tbody>{(items as ContentPage[]).map(row=><tr key={row.id}><td><b>{row.title}</b><small>/{row.slug}</small></td><td>{row.seo_title||"—"}</td><td>{row.published?"Опубликована":"Черновик"}</td><td>{new Date(row.updated_at||"").toLocaleDateString("ru-RU")}</td><td><button className="ops-edit" type="button" onClick={()=>{setContent({slug:row.slug,title:row.title,description:row.description,body:row.body,seoTitle:row.seo_title,seoDescription:row.seo_description,published:row.published});setShowForm(true);}}>Редактировать</button></td></tr>)}</tbody></table>{items.length===0&&<div className="ops-empty">Материалы CMS ещё не добавлены.</div>}</div>}
    </section>
    <p className="ops-footnote">Данные доступны только авторизованному администратору. Все изменения сохраняются в общей базе Neon и фиксируются в журнале операций.</p>
  </main>;
}
