*, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }

:root {
  --bg: #0d0f14;
  --panel: #151822;
  --panel2: #1b1f2c;
  --bd: rgba(255,255,255,.08);
  --tx: #e7e9ef;
  --tx2: #9198ab;
  --tx3: #5c6178;
  --ac: #4a86ff;
  --red: #f04438;
  --red-s: rgba(240,68,56,.14);
  --amber: #f5a623;
  --amber-s: rgba(245,166,35,.14);
  --green: #22c55e;
  --green-s: rgba(34,197,94,.14);
  --gold: #eab308;
  --gold-s: rgba(234,179,8,.14);
  --r: 12px;
  --rs: 8px;
}

html, body { background: var(--bg); color: var(--tx); font-family: 'Inter', system-ui, sans-serif; font-size: 14px; }
a { color: var(--ac); text-decoration: none; }
a:hover { text-decoration: underline; }
button { font-family: inherit; cursor: pointer; }

.topbar {
  position: sticky;
  top: 0;
  z-index: 100;
  background: var(--panel);
  border-bottom: 1px solid var(--bd);
  padding: 14px 22px;
  display: flex;
  align-items: center;
  gap: 20px;
  flex-wrap: wrap;
}
.tb-brand { font-size: 1.05rem; font-weight: 700; display: flex; align-items: center; gap: 8px; }
.tb-brand i { color: var(--red); }
.tb-stats { display: flex; gap: 18px; font-size: .78rem; color: var(--tx2); }
.tb-stats strong { color: var(--tx); font-weight: 700; font-variant-numeric: tabular-nums; }
.tb-right { margin-left: auto; display: flex; align-items: center; gap: 12px; }
.tb-sort { display: flex; gap: 4px; background: var(--panel2); border-radius: 20px; padding: 3px; }
.tb-sort button { border: none; background: none; color: var(--tx2); font-size: .72rem; font-weight: 600; padding: 6px 12px; border-radius: 16px; }
.tb-sort button.active { background: var(--ac); color: #fff; }
.tb-btn { display: inline-flex; align-items: center; gap: 6px; padding: 7px 14px; border-radius: var(--rs); background: var(--panel2); border: 1px solid var(--bd); color: var(--tx2); font-size: .76rem; font-weight: 600; }
.tb-btn:hover { color: var(--tx); text-decoration: none; }

.main { max-width: 1100px; margin: 0 auto; padding: 22px; }

.empty-state { text-align: center; padding: 80px 20px; color: var(--tx3); }
.empty-state i { font-size: 2.4rem; opacity: .3; margin-bottom: 12px; display: block; color: var(--green); }

.report-card { background: var(--panel); border: 1px solid var(--bd); border-radius: var(--r); margin-bottom: 16px; overflow: hidden; }
.rc-main { display: flex; gap: 16px; padding: 18px; }
.rc-thumb { width: 130px; height: 130px; object-fit: cover; border-radius: var(--rs); flex-shrink: 0; background: #000; }
.rc-body { flex: 1; min-width: 0; }
.rc-top-row { display: flex; align-items: flex-start; justify-content: space-between; gap: 10px; flex-wrap: wrap; margin-bottom: 8px; }
.rc-title { font-size: 1rem; font-weight: 700; color: var(--tx); }
.rc-report-badge { display: inline-flex; align-items: center; gap: 5px; background: var(--red-s); color: #ff7a6e; padding: 4px 11px; border-radius: 20px; font-size: .74rem; font-weight: 700; flex-shrink: 0; }

.rc-reasons { display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 10px; }
.reason-pill { display: inline-block; background: var(--amber-s); color: var(--amber); font-size: .68rem; font-weight: 600; padding: 3px 10px; border-radius: 12px; }

.rc-meta-row { display: flex; flex-wrap: wrap; gap: 14px; font-size: .72rem; color: var(--tx3); margin-bottom: 12px; }
.rc-meta-row span { display: flex; align-items: center; gap: 5px; }

.badge { display: inline-block; padding: 2px 9px; border-radius: 10px; font-size: .64rem; font-weight: 700; text-transform: uppercase; letter-spacing: .03em; }
.status-approved { background: var(--green-s); color: var(--green); }
.status-pending { background: var(--amber-s); color: var(--amber); }
.status-rejected, .status-suspended, .status-banned { background: var(--red-s); color: #ff7a6e; }
.status-archived { background: rgba(255,255,255,.06); color: var(--tx3); }
.status-active { background: var(--green-s); color: var(--green); }

.rc-actions { display: flex; gap: 8px; flex-wrap: wrap; }
.btn-sm { display: inline-flex; align-items: center; gap: 6px; padding: 6px 13px; border-radius: 18px; border: 1px solid var(--bd); background: var(--panel2); color: var(--tx2); font-size: .72rem; font-weight: 600; transition: all .15s; }
.btn-sm:hover { color: var(--tx); }
.btn-neutral:hover { border-color: var(--ac); }
.btn-danger { border-color: rgba(240,68,56,.3); color: #ff7a6e; }
.btn-danger:hover { background: var(--red-s); border-color: var(--red); }
.btn-toggle-details.open i { transform: rotate(180deg); }
.btn-toggle-details i { transition: transform .2s; }

.rc-details { display: none; border-top: 1px solid var(--bd); padding: 18px; background: rgba(0,0,0,.15); }
.rc-details.open { display: block; }
.rc-section { margin-bottom: 22px; }
.rc-section:last-child { margin-bottom: 0; }
.rc-section-title { font-size: .78rem; font-weight: 700; color: var(--tx2); margin-bottom: 10px; display: flex; align-items: center; gap: 7px; text-transform: uppercase; letter-spacing: .04em; }
.rc-section-title i { color: var(--ac); }

.profile-card { display: flex; gap: 14px; background: var(--panel2); border: 1px solid var(--bd); border-radius: var(--rs); padding: 14px; }
.profile-ava { width: 52px; height: 52px; border-radius: 50%; background: var(--bd); display: flex; align-items: center; justify-content: center; overflow: hidden; flex-shrink: 0; color: var(--tx3); font-size: 1.1rem; }
.profile-ava img { width: 100%; height: 100%; object-fit: cover; }
.profile-info { flex: 1; min-width: 0; }
.profile-name { font-size: .92rem; font-weight: 700; display: flex; align-items: center; gap: 6px; flex-wrap: wrap; margin-bottom: 2px; }
.verified-tick { color: var(--ac); font-size: .78rem; }
.profile-username { font-size: .76rem; color: var(--tx3); margin-bottom: 10px; }
.role-badge { background: rgba(74,134,255,.14); color: var(--ac); }
.pro-badge { background: var(--gold-s); color: var(--gold); }
.lifetime-badge { background: rgba(191,90,242,.14); color: #bf5af2; }

.profile-meta-grid, .reporter-detail-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); gap: 10px; margin-top: 6px; }
.pmg-lbl { display: block; font-size: .62rem; color: var(--tx3); text-transform: uppercase; letter-spacing: .05em; font-weight: 700; margin-bottom: 2px; }
.pmg-val { display: block; font-size: .8rem; color: var(--tx); font-weight: 500; }
.pmg-val.mono { font-family: 'JetBrains Mono', monospace; font-size: .74rem; }

.profile-socials { display: flex; gap: 10px; flex-wrap: wrap; margin-top: 10px; }
.profile-socials a { font-size: .72rem; padding: 4px 10px; background: rgba(74,134,255,.1); border-radius: 12px; }

.reports-list { display: flex; flex-direction: column; gap: 10px; }
.report-row { background: var(--panel2); border: 1px solid var(--bd); border-radius: var(--rs); padding: 12px 14px; }
.report-row-hdr { display: flex; align-items: center; justify-content: space-between; margin-bottom: 8px; }
.reporter-badge { display: inline-flex; align-items: center; gap: 6px; font-size: .7rem; font-weight: 700; padding: 3px 10px; border-radius: 12px; }
.reporter-badge.guest { background: var(--amber-s); color: var(--amber); }
.reporter-badge.account { background: var(--green-s); color: var(--green); }
.reporter-badge.unknown { background: rgba(255,255,255,.06); color: var(--tx3); }
.report-row-time { font-size: .68rem; color: var(--tx3); }
.report-row-reason { margin-top: 8px; }
.report-row-notes { margin-top: 8px; font-size: .8rem; color: var(--tx2); line-height: 1.55; background: rgba(0,0,0,.2); border-radius: 6px; padding: 8px 10px; white-space: pre-wrap; word-break: break-word; }
.report-row-actions { margin-top: 10px; }

.btn-xs { display: inline-flex; align-items: center; gap: 5px; padding: 4px 10px; border-radius: 14px; border: 1px solid var(--bd); background: transparent; color: var(--tx3); font-size: .68rem; font-weight: 600; }
.btn-xs:hover { color: var(--tx); border-color: var(--ac); }

#toasts { position: fixed; top: 16px; right: 16px; z-index: 9999; display: flex; flex-direction: column; gap: 6px; }
.toast { padding: 10px 14px; border-radius: 8px; font-size: .8rem; font-weight: 600; color: #fff; background: var(--ac); box-shadow: 0 8px 24px rgba(0,0,0,.3); }
.toast.err { background: var(--red); }

@media (max-width: 700px) {
  .rc-main { flex-direction: column; }
  .rc-thumb { width: 100%; height: 180px; }
  .tb-stats { display: none; }
}
