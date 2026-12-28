import { useEffect, useState } from "react";
import { Link, Navigate, Outlet, useLocation } from "react-router-dom";
import { LoaderCircle, ShieldAlert } from "lucide-react";
import { authClient } from "./auth-client";

type AccessState = "checking" | "allowed" | "unauthenticated" | "forbidden" | "error";

export function RequireAdmin() {
  const location = useLocation();
  const { data: session, isPending } = authClient.useSession();
  const [access, setAccess] = useState<AccessState>("checking");
  const sessionUserId = session?.user?.id;

  useEffect(() => {
    let active = true;
    if (isPending) return () => { active = false; };
    if (!sessionUserId) {
      setAccess("unauthenticated");
      return () => { active = false; };
    }

    setAccess("checking");
    fetch("/api/admin-workspace?resource=admin-access", {
      credentials: "same-origin",
      cache: "no-store"
    })
      .then((response) => {
        if (!active) return;
        if (response.ok) setAccess("allowed");
        else if (response.status === 401) setAccess("unauthenticated");
        else if (response.status === 403) setAccess("forbidden");
        else setAccess("error");
      })
      .catch(() => {
        if (active) setAccess("error");
      });

    return () => { active = false; };
  }, [isPending, sessionUserId]);

  if (isPending || access === "checking") {
    return (
      <main className="auth-page auth-page--loading" aria-busy="true">
        <div className="auth-loading-card">
          <LoaderCircle className="auth-spinner-icon" size={24} />
          <p>Проверяем права администратора…</p>
        </div>
      </main>
    );
  }

  if (access === "unauthenticated") {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }

  if (access === "forbidden") {
    return <Navigate to="/" replace />;
  }

  if (access === "error") {
    return (
      <main className="admin-gate">
        <div className="admin-gate-card">
          <div className="admin-gate-icon"><ShieldAlert size={28} /></div>
          <span className="admin-eyebrow">MJL FULFILLMENT · SECURITY</span>
          <h1>Не удалось проверить доступ</h1>
          <p>Сервис проверки прав временно недоступен. Обновите страницу через несколько секунд.</p>
          <div className="admin-gate-actions">
            <button className="admin-button admin-button-primary" type="button" onClick={() => window.location.reload()}>
              Повторить проверку
            </button>
            <Link className="admin-back-link" to="/">Вернуться на сайт</Link>
          </div>
        </div>
      </main>
    );
  }

  return <Outlet />;
}
