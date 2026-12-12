import { useState } from "react";
import { ArrowUpRight, BadgeCheck, Clock3, MapPin, ShieldCheck, Target, Truck, Warehouse } from "lucide-react";
import { Link } from "react-router-dom";

export function WarehouseProof() {
  const items = [
    { icon: MapPin, label: "Локация", title: "Московская область", text: "Склад в селе Беседы. Маршрут до РЦ и время в пути уточняются под конкретную поставку." },
    { icon: Clock3, label: "Скорость", title: "Планирование от 24 часов", text: "Срок обработки и отгрузки фиксируется в заявке после оценки объёма и состава работ." },
    { icon: ShieldCheck, label: "Сохранность", title: "Контроль каждого этапа", text: "Согласуем порядок приёмки, учёта, фотофиксации и материальной ответственности в договоре." },
    { icon: Target, label: "Точность", title: "Проверка до отгрузки", text: "Контроль количества, маркировки и упаковки снижает риск расхождений на стороне маркетплейса." },
  ];
  return <section className="commercial-proof section-wrap" aria-label="Факты о складской работе">
    <div className="commercial-proof-heading"><span className="section-kicker">SMART LOGISTICS NETWORK</span><h2>Контроль поставки — в деталях</h2><p>Понятные процессы вместо неподтверждённых обещаний.</p></div>
    <div className="commercial-proof-grid">{items.map(({icon:Icon,label,title,text})=><article className="commercial-proof-card" key={label}><div className="commercial-proof-icon"><Icon size={20}/></div><span>{label}</span><h3>{title}</h3><p>{text}</p></article>)}</div>
  </section>;
}

export function LeadMagnet() {
  const [contact,setContact] = useState("");
  return <section className="commercial-lead section-wrap">
    <div className="commercial-lead-copy"><span className="section-kicker">ПРЕДЛОЖЕНИЕ ДЛЯ НОВЫХ КЛИЕНТОВ</span><h2>Тестовая партия — с понятными условиями старта</h2><p>Обсудим бесплатный забор товара по Москве до 1 м³ или скидку 20% на первую приёмку. Бонус и условия подтвердит менеджер до начала работ.</p></div>
    <form className="commercial-lead-form" onSubmit={(event)=>{event.preventDefault();window.location.assign(`/contacts?source=lead-magnet&contact=${encodeURIComponent(contact)}`);}}>
      <label htmlFor="commercial-contact">Телефон или Telegram</label><input id="commercial-contact" value={contact} onChange={event=>setContact(event.target.value)} placeholder="+7 900 000-00-00 или @username" required minLength={5}/>
      <button className="button-primary" type="submit">Забрать бонус <ArrowUpRight size={17}/></button><small>Без обязательств. Сначала согласуем условия и доступность бонуса.</small>
    </form>
  </section>;
}

export function TariffCards() {
  const tariffs = [
    {name:"Старт",range:"До 300 единиц",price:"от 18 ₽ / шт.",description:"Для тестирования ниши и первых поставок.",features:["Приёмка и пересчёт","Базовая подготовка","Маркировка и упаковка — по запросу"]},
    {name:"Бизнес",range:"300–2 000 единиц",price:"Индивидуальный расчёт",description:"Регулярные партии с согласованным графиком.",features:["Планирование слотов","Комплексная подготовка","Отчётность по партии"],featured:true},
    {name:"Опт и Китай",range:"От 2 000 единиц",price:"Индивидуальный расчёт",description:"Крупные партии, консолидация и карго-маршруты.",features:["Приёмка оптовых партий","Координация cross-border","Подготовка к WB и Ozon"]},
  ];
  return <section className="commercial-tariffs section-wrap"><div className="section-heading"><div><span className="section-kicker">ТАРИФНЫЕ ПАКЕТЫ</span><h2>Формат работы под ваш объём</h2></div><p>Ориентиры помогают выбрать формат. Финальный прайс зависит от категории, габаритов, маркировки, упаковки и маршрута.</p></div><div className="commercial-tariff-grid">{tariffs.map(t=><article className={t.featured?"commercial-tariff-card is-featured":"commercial-tariff-card"} key={t.name}><span className="commercial-tariff-range">{t.range}</span><h3>{t.name}</h3><strong>{t.price}</strong><p>{t.description}</p><ul>{t.features.map(f=><li key={f}><BadgeCheck size={15}/>{f}</li>)}</ul><Link to="/contacts?source=tariff" className="text-link">Запросить условия <ArrowUpRight size={16}/></Link></article>)}</div><p className="commercial-disclaimer">Тарифы и бонусы на странице — ориентиры для обсуждения, а не публичная оферта. Условия подтверждаются менеджером.</p></section>;
}

export function SellerFaq() {
  const items = [
    ["Как вы страхуете товар и несёте ли ответственность за брак или утерю?","Порядок приёмки, фиксации состояния, ответственности и возможного страхования согласуется в договоре. При выявлении расхождений или повреждений оформляем фиксацию и действуем по согласованному регламенту."],
    ["Работаете ли вы с маркировкой «Честный ЗНАК» и ЭДО?","Подготовка маркировки и электронного документооборота согласуется под категорию товара и документы поставщика. До старта проверим требования и доступность нужного процесса."],
    ["Как быстро товар попадает на склад WB или Ozon после приёмки?","Ориентир по сроку — от 24 часов после приёмки, если объём, маркировка, упаковка и слот маркетплейса позволяют выполнить поставку. Точный срок подтверждаем по партии."],
    ["Забираете ли вы грузы с рынков и карго?","Возможность забора с ТЯК «Москва», «Садовод», «Южные Ворота» и карго-терминалов рассчитывается отдельно по адресу, объёму и времени подачи транспорта."],
    ["Какой минимальный объём партии для начала работы?","Можно обсудить тестовую партию от 50 единиц. Минимальный объём зависит от товара, состава операций и логистики."],
  ];
  return <section className="commercial-faq section-wrap"><div className="section-heading"><div><span className="section-kicker">FAQ / ДЛЯ СЕЛЛЕРОВ</span><h2>Ответы на важные вопросы</h2></div><p>Условия по каждой поставке фиксируем до начала обработки.</p></div><div className="commercial-faq-list">{items.map(([q,a],i)=><details className="commercial-faq-item" key={q}><summary><span><small>0{i+1}</small>{q}</span><span className="faq-plus">+</span></summary><p>{a}</p></details>)}</div></section>;
}

export function ChinaCrossBorderDetails() {
  const items = [
    {icon:Warehouse,title:"Выкуп и проверка в Китае",text:"Организация выкупа и проверки товара на складе в Иу или Гуанчжоу. Фото- и видеоотчёт до отправки в Россию — по согласованному заданию."},
    {icon:Truck,title:"Прямая передача на фулфилмент",text:"Планируем доставку карго сразу на склад MJL, чтобы сократить лишние перегрузки и повторную обработку."},
    {icon:BadgeCheck,title:"Подготовка под ключ",text:"После прибытия партии согласуем приёмку, маркировку, упаковку и подготовку поставки к требованиям Wildberries и Ozon."},
  ];
  return <section className="china-crossborder section-wrap"><div className="section-heading"><div><span className="section-kicker">CROSS-BORDER / CHINA → RUSSIA</span><h2>От поставщика в Китае до готовой поставки</h2></div><p>Каждый этап и ответственность сторон согласуются до отправки груза.</p></div><div className="china-crossborder-grid">{items.map(({icon:Icon,title,text})=><article key={title}><Icon size={22}/><h3>{title}</h3><p>{text}</p></article>)}</div></section>;
}
