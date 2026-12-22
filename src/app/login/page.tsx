"use client";
import Link from "next/link";
import { FormEvent, useState } from "react";
export default function LoginPage() {
  const [mode,setMode]=useState<"login"|"register">("login");
  const [message,setMessage]=useState("");
  const [busy,setBusy]=useState(false);
  async function submit(event:FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setMessage("");
    const form=new FormData(event.currentTarget);
    try {
      const response=await fetch("/api/v1/auth/"+(mode==="login"?"login":"register"),{
        method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(Object.fromEntries(form))
      });
      const data=await response.json();
      if(!response.ok) throw new Error(data.error||"Unable to continue.");
      window.location.href="/workspace";
    } catch(error) {
      setMessage(error instanceof Error?error.message:"Something went wrong.");
    } finally { setBusy(false); }
  }
  return (
    <main className="flex min-h-screen items-center justify-center px-5 py-10">
      <div className="w-full max-w-md">
        <div className="mb-8 flex flex-col items-center">
          <div aria-hidden="true" className="zulu-login-mark relative mb-5 h-28 w-28">
            <span className="zulu-login-ring absolute inset-0 rounded-[38%] border border-violet-300/50" />
            <span className="zulu-login-ring zulu-login-ring--inner absolute inset-3 rounded-full border border-blue-300/30" />
            <span className="zulu-login-glow absolute inset-5 rounded-full bg-gradient-to-br from-violet-500/60 to-blue-500/40 blur-xl" />
            <span className="absolute inset-0 flex items-center justify-center text-5xl font-semibold tracking-[-0.08em] text-white">Z</span>
            <span className="zulu-login-orbit absolute -right-1 top-5 h-3 w-3 rounded-full bg-blue-300 shadow-[0_0_20px_#60a5fa]" />
            <span className="zulu-login-orbit zulu-login-orbit--two absolute -bottom-1 left-7 h-2.5 w-2.5 rounded-full bg-violet-300 shadow-[0_0_18px_#a78bfa]" />
          </div>
          <Link href="/" className="text-xl font-semibold tracking-tight">ZULU <span className="text-violet-400">AI</span></Link>
          <p className="mt-2 text-xs tracking-[0.18em] text-zinc-500">THINK · CREATE · BUILD</p>
        </div>
        <div className="mt-2 rounded-3xl border border-white/10 bg-white/[0.03] p-6 sm:p-8">
          <h1 className="text-2xl font-semibold">{mode==="login"?"Welcome back":"Request tester access"}</h1>
          <p className="mt-2 text-sm text-zinc-400">{mode==="login"?"Sign in to your private workspace.":"Registration is invite-only during early access."}</p>
          <form onSubmit={submit} className="mt-7 space-y-4">
            <label className="block text-sm text-zinc-300">Email
              <input required name="email" type="email" autoComplete="email" className="mt-2 w-full rounded-xl border border-white/10 bg-black/30 px-4 py-3 outline-none focus:border-violet-400"/>
            </label>
            <label className="block text-sm text-zinc-300">Password
              <input required name="password" type="password" minLength={10} autoComplete={mode==="login"?"current-password":"new-password"} className="mt-2 w-full rounded-xl border border-white/10 bg-black/30 px-4 py-3 outline-none focus:border-violet-400"/>
            </label>
            {mode==="register"&&<>
              <label className="block text-sm text-zinc-300">Name
                <input name="name" maxLength={80} className="mt-2 w-full rounded-xl border border-white/10 bg-black/30 px-4 py-3 outline-none focus:border-violet-400"/>
              </label>
              <label className="block text-sm text-zinc-300">Invitation code
                <input required name="inviteCode" type="password" autoComplete="off" className="mt-2 w-full rounded-xl border border-white/10 bg-black/30 px-4 py-3 outline-none focus:border-violet-400"/>
              </label>
            </>}
            {message&&<p role="alert" className="text-sm text-rose-300">{message}</p>}
            <button disabled={busy} className="w-full rounded-xl bg-violet-500 px-4 py-3 font-semibold disabled:opacity-50">
              {busy?"Please wait…":mode==="login"?"Sign in":"Create tester account"}
            </button>
          </form>
          <button type="button" onClick={()=>{setMode(mode==="login"?"register":"login");setMessage("");}} className="mt-5 text-sm text-violet-300">
            {mode==="login"?"Have an invitation? Create an account":"Already registered? Sign in"}
          </button>
          <p className="mt-6 text-xs leading-5 text-zinc-600">Private early access. Your invitation code is checked only on the server.</p>
        </div>
      </div>
    </main>
  );
}
