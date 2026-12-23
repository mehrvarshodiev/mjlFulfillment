import { useEffect, useState } from "react";
import { ArrowLeft, FileText } from "lucide-react";
import { Link, useParams } from "react-router-dom";
import "../styles/cms-page.css";

type PageData = { slug: string; title: string; description: string; body: string; seo_title: string; seo_description: string };
export function CmsPage() {
  const { slug = "" } = useParams();
  const [page,setPage] = useState<PageData|null>(null);
  const [loading,setLoading] = useState(true);
  const [error,setError] = useState(false);
  useEffect(()=>{
    let active=true;
    setLoading(true);setError(false);
    fetch(`/api/content?slug=${encodeURIComponent(slug)}`,{cache:"no-store"})
      .then(async response=>{const result=await response.json() as {ok?:boolean;page?:PageData};if(!response.ok||!result.ok||!result.page)throw new Error("not_found");if(active)setPage(result.page);})
      .catch(()=>{if(active){setPage(null);setError(true);}})
      .finally(()=>{if(active)setLoading(false);});
    return ()=>{active=false;};
  },[slug]);
  useEffect(()=>{
    if(!page)return;
    document.title=page.seo_title||page.title;
    const description=document.querySelector('meta[name="description"]');
    if(description)description.setAttribute("content",page.seo_description||page.description);
  },[page]);
  return <main className="cms-page"><Link to="/" className="cms-back"><ArrowLeft size={16}/> На главную</Link>
    {loading?<div className="cms-state"><span className="auth-spinner"/>Загрузка страницы…</div>
      :error||!page?<div className="cms-state"><FileText size={28}/><h1>Страница не найдена</h1><p>Возможно, материал ещё не опубликован или адрес изменился.</p><Link to="/" className="cms-home-link">Вернуться на сайт</Link></div>
      :<article className="cms-article"><span className="cms-kicker">MJL FULFILLMENT / INFORMATION</span><h1>{page.title}</h1>{page.description&&<p className="cms-description">{page.description}</p>}<div className="cms-body">{page.body}</div></article>}
  </main>;
}
