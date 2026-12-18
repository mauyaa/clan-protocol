"use client";

import PageArt from "../PageArt";
import { Avatar } from "../confidential/ui";
import "../confidential/confidential.css";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { ArrowRight, ArrowUpRight, BadgeCheck, TriangleAlert } from "lucide-react";
import { AGENT_ID, AGENT_NAME, IDENTITY_REGISTRY, describeAsset, isEnsName, readAgent, type AgentProfile } from "../ens";
import { PAY } from "../pay";
import { readFee, type Fee } from "../chain";
import { NET } from "../network";

/**
 * The settlement agent, as anyone can check it before money moves: every line below is read live from ENSv2 on
 * Sepolia (and the ERC-8004 registry), nothing is stored by clan. Any other name can be looked up the same way.
 */
const short = (a: string) => `${a.slice(0, 6)}…${a.slice(-4)}`;
const when = (s: number | null) => (s ? new Date(s * 1000).toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" }) : "");

function Mark({ ok }: { ok: boolean }) {
  return ok ? <BadgeCheck size={14} className="ag-ok" aria-label="Verified" /> : <TriangleAlert size={14} className="ag-warn" aria-label="Not verified" />;
}

/** A record is written by whoever owns the name: only plain https links become clickable (never javascript:, data:, …). */
function safeLink(url: string): string | null {
  try { const u = new URL(url); return u.protocol === "https:" ? u.href : null; } catch { return null; }
}

export default function AgentProfileView() {
  const [name, setName] = useState(AGENT_NAME);
  const [query, setQuery] = useState(AGENT_NAME);
  const [profile, setProfile] = useState<AgentProfile | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fee, setFee] = useState<Fee | null>(null);

  const load = useCallback(async (n: string) => {
    if (!n) return;
    setLoading(true);
    setError(null);
    try {
      setProfile(await readAgent(n, n === AGENT_NAME ? AGENT_ID : ""));
    } catch {
      setProfile(null);
      setError(`Couldn't read ${n} from ENS just now.`);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const t = setTimeout(() => { load(name); }, 0);
    return () => clearTimeout(t);
  }, [name, load]);
  useEffect(() => { readFee(PAY).then(setFee).catch(() => {}); }, []);

  if (!NET.ens) {
    return (
      <div className="pay m-wide">
        <div className="pay-card e-card ag">
          <PageArt art="agent" />
          <h1 className="e-title">Settlement agent</h1>
          <p className="e-line">Agent identity runs on the Ethereum Sepolia version of clan.</p>
        </div>
      </div>
    );
  }

  const isOwn = profile?.name === AGENT_NAME;
  const feeProven = Boolean(fee && profile?.accounts.some((a) => a.verified && a.address.toLowerCase() === fee.recipient));
  const find = (q: string) => { const n = q.trim().toLowerCase(); if (isEnsName(n)) setName(n); else setError("Enter an ENS name ending in .eth"); };

  return (
    <div className="pay m-wide">
      <div className="pay-card e-card ag">
        <PageArt art="agent" />
        <h1 className="e-title">Settlement agent</h1>
        <p className="e-line">Check what an agent proves before it moves money. Every line is read from ENS.</p>

        <form className="t-paste" onSubmit={(e) => { e.preventDefault(); find(query); }}>
          <label className="sr-only" htmlFor="ag-q">An agent&apos;s ENS name</label>
          <input id="ag-q" className={`t-input${error ? " is-bad" : ""}`} value={query} placeholder="name.eth"
            autoCapitalize="off" autoCorrect="off" spellCheck={false} onChange={(e) => { setQuery(e.target.value); setError(null); }} />
          <button type="submit" className="m-send t-go" disabled={!query.trim()} aria-label="Look it up"><ArrowRight size={18} strokeWidth={2.5} aria-hidden /></button>
        </form>
        {error && <p className="m-error" role="alert">{error}</p>}

        {loading && <p className="e-calm ag-wait" aria-live="polite">Reading {name}…</p>}

        {profile && !loading && (
          <>
            <div className="ag-who">
              <Avatar address={profile.address ?? profile.name} size={48} ring={false} />
              <span className="c-person">
                <b>{profile.name}</b>
                {profile.address
                  ? <a href={`${NET.explorer}/address/${profile.address}`} target="_blank" rel="noreferrer">{short(profile.address)} <ArrowUpRight size={11} aria-hidden /></a>
                  : <small>No address set</small>}
              </span>
            </div>

            <ul className="ag-rows">
              <li>
                <span className="ag-k">What it does</span>
                {profile.context ? <pre className="ag-context">{profile.context}</pre> : <span className="ag-none">Not set</span>}
                {profile.endpoints.length > 0 && (
                  <ul className="ag-list">
                    {profile.endpoints.map((e) => <li key={e.protocol}><span>{e.protocol}</span>{safeLink(e.url) ? <a href={safeLink(e.url)!} target="_blank" rel="noopener noreferrer nofollow">{e.url}</a> : <em title="Only https links open from here">{e.url}</em>}</li>)}
                  </ul>
                )}
              </li>
              <li>
                <span className="ag-k">On-chain identity</span>
                <span className="ag-line"><Mark ok={profile.registry.ok} /> {profile.registry.detail}</span>
                {profile.registry.owner && <span className="ag-sub">Owned by <a href={`${NET.explorer}/address/${profile.registry.owner}`} target="_blank" rel="noreferrer">{short(profile.registry.owner)}</a> in the <a href={`${NET.explorer}/address/${IDENTITY_REGISTRY}`} target="_blank" rel="noreferrer">identity registry</a></span>}
              </li>
              <li>
                <span className="ag-k">Accounts it controls</span>
                {profile.accounts.length ? (
                  <ul className="ag-list">
                    {profile.accounts.map((a) => (
                      <li key={a.address}>
                        <Mark ok={a.verified} />
                        <a href={`${NET.explorer}/address/${a.address}`} target="_blank" rel="noreferrer">{short(a.address)}</a>
                        <em>{a.detail}{a.expiresAt && a.verified ? `, until ${when(a.expiresAt)}` : ""}</em>
                      </li>
                    ))}
                  </ul>
                ) : <span className="ag-none">None listed</span>}
                {isOwn && fee && <span className="ag-line"><Mark ok={feeProven} /> {feeProven ? "clan's fee goes to one of these accounts" : `clan's fee goes to ${short(fee.recipient)}, which this name doesn't prove`}</span>}
              </li>
              <li>
                <span className="ag-k">Accepts</span>
                {profile.preference?.length
                  ? <ol className="ag-pref">{profile.preference.map((p, i) => <li key={i}>{describeAsset(p)}</li>)}</ol>
                  : <span className="ag-none">Not set</span>}
              </li>
            </ul>

            <Link href="/send" className="pay-send">
              <span className="pay-send-label"><span>Settle a payout</span></span>
            </Link>
          </>
        )}
      </div>
    </div>
  );
}
