"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { formatDisplayDate } from "@/lib/dates";
import styles from "./admin.module.css";

interface AdminCounts {
  total: number;
  scheduled: number;
  processing: number;
  sent: number;
  failed: number;
}

interface ByDateRow {
  deliver_date: string;
  count: number;
  scheduled_count: number;
  sent_count: number;
  failed_count: number;
}

interface AdminLetterItem {
  id: string;
  sender_name: string | null;
  recipient_email: string;
  subject: string;
  deliver_date: string;
  deliver_at: string;
  status: string;
  retry_count: number;
  sent_at: string | null;
  created_at: string;
}

interface AdminPayload {
  counts: AdminCounts;
  byDate: ByDateRow[];
  letters: AdminLetterItem[];
  mailProvider: string;
}

function StatusBadge({ status }: { status: string }) {
  const cls =
    status === "sent"
      ? styles.badgeSent
      : status === "failed"
        ? styles.badgeFailed
        : status === "processing"
          ? styles.badgeProcessing
          : styles.badgeScheduled;

  return <span className={`${styles.badge} ${cls}`}>{status}</span>;
}

export function AdminDashboard({ eventName }: { eventName: string }) {
  const [authLoading, setAuthLoading] = useState(true);
  const [configured, setConfigured] = useState(true);
  const [authenticated, setAuthenticated] = useState(false);

  const [password, setPassword] = useState("");
  const [authError, setAuthError] = useState<string | null>(null);
  const [loggingIn, setLoggingIn] = useState(false);

  const [data, setData] = useState<AdminPayload | null>(null);
  const [dataError, setDataError] = useState<string | null>(null);
  const [loadingData, setLoadingData] = useState(false);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingEmail, setEditingEmail] = useState("");
  const [savingEdit, setSavingEdit] = useState(false);

  const [dispatching, setDispatching] = useState(false);
  const [banner, setBanner] = useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);

  const fetchLetters = useCallback(async () => {
    setLoadingData(true);
    setDataError(null);
    try {
      const res = await fetch("/api/admin/letters", { cache: "no-store" });
      if (res.status === 401) {
        setAuthenticated(false);
        return;
      }
      const json = (await res.json()) as AdminPayload & { error?: string };
      if (!res.ok) {
        setDataError(json.error || "Failed to load organizer metrics.");
        return;
      }
      setData(json);
    } catch {
      setDataError("Network error while loading admin data.");
    } finally {
      setLoadingData(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetch("/api/admin/auth", { cache: "no-store" })
      .then((res) => res.json())
      .then((json: { authenticated?: boolean; configured?: boolean }) => {
        if (!active) return;
        setConfigured(json.configured ?? true);
        const authed = Boolean(json.authenticated);
        setAuthenticated(authed);
        setAuthLoading(false);
        if (authed) {
          void fetchLetters();
        }
      })
      .catch(() => {
        if (!active) return;
        setAuthLoading(false);
      });

    return () => {
      active = false;
    };
  }, [fetchLetters]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoggingIn(true);
    setAuthError(null);
    try {
      const res = await fetch("/api/admin/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      const json = (await res.json()) as {
        authenticated?: boolean;
        error?: string;
      };
      if (!res.ok || !json.authenticated) {
        setAuthError(json.error || "Sign in failed.");
        return;
      }
      setPassword("");
      setAuthenticated(true);
      await fetchLetters();
    } catch {
      setAuthError("Network error while signing in.");
    } finally {
      setLoggingIn(false);
    }
  };

  const handleLogout = async () => {
    await fetch("/api/admin/auth", { method: "DELETE" });
    setAuthenticated(false);
    setData(null);
  };

  const handleDispatchNow = async () => {
    setDispatching(true);
    setBanner(null);
    try {
      const res = await fetch("/api/admin/dispatch-now", { method: "POST" });
      const json = (await res.json()) as {
        ok?: boolean;
        claimed?: number;
        sent?: number;
        retried?: number;
        failed?: number;
        remainingDue?: number;
        error?: string;
      };
      if (!res.ok) {
        setBanner({
          type: "err",
          text: json.error || "Manual dispatch failed.",
        });
        return;
      }
      setBanner({
        type: "ok",
        text: `Dispatch complete — claimed ${json.claimed ?? 0}, sent ${json.sent ?? 0}, retried ${json.retried ?? 0}, failed ${json.failed ?? 0}, remaining due ${json.remainingDue ?? 0}.`,
      });
      await fetchLetters();
    } catch {
      setBanner({
        type: "err",
        text: "Network error while triggering dispatch.",
      });
    } finally {
      setDispatching(false);
    }
  };

  const handleSaveEmailEdit = async (
    letter: AdminLetterItem,
    resetToScheduled: boolean
  ) => {
    setSavingEdit(true);
    setBanner(null);
    try {
      const res = await fetch("/api/admin/letters", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: letter.id,
          recipientEmail: editingEmail,
          resetToScheduled,
        }),
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        setBanner({
          type: "err",
          text: json.error || "Could not update email.",
        });
        return;
      }
      setEditingId(null);
      setEditingEmail("");
      setBanner({
        type: "ok",
        text: resetToScheduled
          ? "Updated recipient email and re-queued letter for delivery."
          : "Updated recipient email address.",
      });
      await fetchLetters();
    } catch {
      setBanner({ type: "err", text: "Network error while updating email." });
    } finally {
      setSavingEdit(false);
    }
  };

  const filteredLetters = useMemo(() => {
    if (!data) return [];
    const needle = search.trim().toLowerCase();
    return data.letters.filter((item) => {
      if (statusFilter !== "all" && item.status !== statusFilter) {
        return false;
      }
      if (!needle) return true;
      return (
        item.recipient_email.toLowerCase().includes(needle) ||
        (item.sender_name ?? "").toLowerCase().includes(needle) ||
        item.subject.toLowerCase().includes(needle) ||
        item.deliver_date.includes(needle)
      );
    });
  }, [data, search, statusFilter]);

  return (
    <div className={styles.shell}>
      <div className={styles.topBar}>
        <div className={styles.navLinks}>
          <Link href="/" className={styles.navLink}>
            &larr; Letter Composer
          </Link>
          <Link href="/qr" className={styles.navLink}>
            QR Code Studio
          </Link>
        </div>
        {authenticated ? (
          <button
            id="admin-logout-btn"
            type="button"
            className={styles.ghostBtn}
            onClick={handleLogout}
          >
            Sign Out
          </button>
        ) : null}
      </div>

      {authLoading ? (
        <div className={styles.loginCard}>
          <p>Checking organizer session…</p>
        </div>
      ) : !authenticated ? (
        <main className={styles.loginCard}>
          <p
            style={{
              fontSize: "0.72rem",
              letterSpacing: "0.18em",
              textTransform: "uppercase",
              color: "#76508c",
              fontWeight: 700,
              marginBottom: "0.35rem",
            }}
          >
            JPIA DLSL · {eventName}
          </p>
          <h1
            style={{
              fontFamily: "var(--font-display), Georgia, serif",
              fontSize: "1.6rem",
              color: "#2e1646",
              marginBottom: "0.45rem",
            }}
          >
            Organizer Admin
          </h1>
          <p
            style={{
              fontSize: "0.88rem",
              color: "#614b70",
              marginBottom: "1.2rem",
            }}
          >
            Monitor scheduled letters and delivery status. Letter contents stay
            encrypted and private.
          </p>

          {!configured ? (
            <div className={`${styles.notice} ${styles.noticeErr}`}>
              <code>ADMIN_PASSWORD</code> is not set in environment variables.
            </div>
          ) : null}

          {authError ? (
            <div className={`${styles.notice} ${styles.noticeErr}`}>
              {authError}
            </div>
          ) : null}

          <form onSubmit={handleLogin}>
            <div className={styles.field}>
              <label htmlFor="admin-password" className={styles.label}>
                Organizer Password
              </label>
              <input
                id="admin-password"
                type="password"
                className={styles.input}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                autoComplete="current-password"
              />
            </div>
            <button
              id="admin-login-btn"
              type="submit"
              className={styles.primaryBtn}
              style={{ width: "100%" }}
              disabled={loggingIn || !configured}
            >
              {loggingIn ? "Signing In…" : "Open Organizer Dashboard"}
            </button>
          </form>
        </main>
      ) : (
        <main>
          <header className={styles.header}>
            <div>
              <p className={styles.eyebrow}>JPIA DLSL · {eventName}</p>
              <h1 className={styles.title}>Organizer Archive Overview</h1>
            </div>
            <div className={styles.headerActions}>
              <button
                type="button"
                className={styles.ghostBtn}
                disabled={loadingData}
                onClick={() => void fetchLetters()}
              >
                {loadingData ? "Refreshing…" : "Refresh"}
              </button>
              <button
                id="admin-dispatch-btn"
                type="button"
                className={styles.primaryBtn}
                disabled={dispatching}
                onClick={handleDispatchNow}
              >
                {dispatching ? "Dispatching…" : "Run Due Dispatch Now"}
              </button>
            </div>
          </header>

          <div className={styles.privacyBanner}>
            <span>
              <strong>Privacy Guarantee:</strong> Letter contents are encrypted
              with AES-256-GCM and are never decrypted or visible here.
            </span>
            {data ? (
              <span>
                Active Mailer: <strong>{data.mailProvider}</strong>
              </span>
            ) : null}
          </div>

          {banner ? (
            <div
              className={`${styles.notice} ${
                banner.type === "ok" ? styles.noticeOk : styles.noticeErr
              }`}
              role="status"
            >
              {banner.text}
            </div>
          ) : null}

          {dataError ? (
            <div className={`${styles.notice} ${styles.noticeErr}`}>
              {dataError}
            </div>
          ) : null}

          {data ? (
            <>
              <section className={styles.kpiGrid} aria-label="Letter Counts">
                <div className={styles.kpiBox}>
                  <div className={styles.kpiLabel}>Total Collected</div>
                  <div className={styles.kpiValue}>{data.counts.total}</div>
                </div>
                <div className={styles.kpiBox}>
                  <div className={styles.kpiLabel}>Scheduled</div>
                  <div className={styles.kpiValue}>{data.counts.scheduled}</div>
                </div>
                <div className={styles.kpiBox}>
                  <div className={styles.kpiLabel}>Sent</div>
                  <div className={styles.kpiValue}>{data.counts.sent}</div>
                </div>
                <div className={styles.kpiBox}>
                  <div className={styles.kpiLabel}>Failed</div>
                  <div className={styles.kpiValue}>{data.counts.failed}</div>
                </div>
              </section>

              <section className={styles.card}>
                <h2 className={styles.cardTitle}>Schedule Breakdown by Date</h2>
                {data.byDate.length === 0 ? (
                  <p style={{ fontSize: "0.88rem", color: "#614b70" }}>
                    No letters have been scheduled yet.
                  </p>
                ) : (
                  <div className={styles.tableWrap}>
                    <table className={styles.table}>
                      <thead>
                        <tr>
                          <th>Delivery Date (8:00 AM PHT)</th>
                          <th>Total</th>
                          <th>Scheduled</th>
                          <th>Sent</th>
                          <th>Failed</th>
                        </tr>
                      </thead>
                      <tbody>
                        {data.byDate.map((row) => (
                          <tr key={row.deliver_date}>
                            <td>
                              <strong>{formatDisplayDate(row.deliver_date)}</strong>{" "}
                              <span style={{ color: "#765d86", fontSize: "0.78rem" }}>
                                ({row.deliver_date})
                              </span>
                            </td>
                            <td>{row.count}</td>
                            <td>{row.scheduled_count}</td>
                            <td>{row.sent_count}</td>
                            <td>{row.failed_count}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>

              <section className={styles.card}>
                <h2 className={styles.cardTitle}>
                  Latest Letters (Metadata Only)
                </h2>
                <div className={styles.toolbar}>
                  <input
                    type="search"
                    className={styles.input}
                    placeholder="Filter by recipient email, name, subject, or YYYY-MM-DD…"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                  />
                  <select
                    className={styles.select}
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                    aria-label="Filter by status"
                  >
                    <option value="all">All Statuses</option>
                    <option value="scheduled">Scheduled</option>
                    <option value="sent">Sent</option>
                    <option value="failed">Failed</option>
                    <option value="processing">Processing</option>
                  </select>
                </div>

                {filteredLetters.length === 0 ? (
                  <p style={{ fontSize: "0.88rem", color: "#614b70" }}>
                    No matching letters found.
                  </p>
                ) : (
                  <div className={styles.tableWrap}>
                    <table className={styles.table}>
                      <thead>
                        <tr>
                          <th>Recipient</th>
                          <th>From / Subject</th>
                          <th>Delivery Date</th>
                          <th>Status</th>
                          <th>Action</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredLetters.map((letter) => (
                          <tr key={letter.id}>
                            <td>
                              {editingId === letter.id ? (
                                <div className={styles.inlineEditForm}>
                                  <input
                                    type="email"
                                    className={styles.input}
                                    style={{ padding: "0.4rem 0.6rem", minWidth: "200px" }}
                                    value={editingEmail}
                                    onChange={(e) =>
                                      setEditingEmail(e.target.value)
                                    }
                                  />
                                  <button
                                    type="button"
                                    className={styles.primaryBtn}
                                    style={{ padding: "0.4rem 0.7rem", fontSize: "0.78rem" }}
                                    disabled={savingEdit}
                                    onClick={() =>
                                      handleSaveEmailEdit(
                                        letter,
                                        letter.status === "failed"
                                      )
                                    }
                                  >
                                    {letter.status === "failed"
                                      ? "Save & Requeue"
                                      : "Save"}
                                  </button>
                                  <button
                                    type="button"
                                    className={styles.smallBtn}
                                    disabled={savingEdit}
                                    onClick={() => {
                                      setEditingId(null);
                                      setEditingEmail("");
                                    }}
                                  >
                                    Cancel
                                  </button>
                                </div>
                              ) : (
                                <strong>{letter.recipient_email}</strong>
                              )}
                            </td>
                            <td>
                              <div>{letter.subject}</div>
                              {letter.sender_name ? (
                                <div style={{ fontSize: "0.76rem", color: "#614b70" }}>
                                  From: {letter.sender_name}
                                </div>
                              ) : null}
                            </td>
                            <td>{letter.deliver_date}</td>
                            <td>
                              <StatusBadge status={letter.status} />
                            </td>
                            <td>
                              {letter.status !== "sent" &&
                              editingId !== letter.id ? (
                                <button
                                  type="button"
                                  className={styles.smallBtn}
                                  onClick={() => {
                                    setEditingId(letter.id);
                                    setEditingEmail(letter.recipient_email);
                                  }}
                                >
                                  Fix Email
                                </button>
                              ) : (
                                <span style={{ fontSize: "0.76rem", color: "#765d86" }}>
                                  —
                                </span>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
            </>
          ) : null}
        </main>
      )}
    </div>
  );
}
