"use client";

import React, { useState } from "react";
import {
  Sparkles,
  Mail,
  Lock,
  ArrowLeft,
  CheckCircle2,
  KeyRound,
  AlertCircle,
} from "lucide-react";
import { useCRMStore } from "@/hooks/useCRMStore";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Label } from "@/components/ui/label";
import { Alert } from "@/components/ui/alert";

type AuthMode = "login" | "forgot" | "emailSent" | "resetPassword";

export function AuthScreen() {
  const { t, auth, login, updateAdminPassword, showToast } = useCRMStore();
  const [mode, setMode] = useState<AuthMode>("login");
  const [email, setEmail] = useState(auth.adminEmail);
  const [password, setPassword] = useState(auth.password);
  const [resetEmail, setResetEmail] = useState(auth.adminEmail);
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    const ok = await login(email, password);
    if (!ok) {
      setError(t.auth.invalidError);
    }
  };

  const handleForgotSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!resetEmail.trim()) return;
    setMode("emailSent");
  };

  const handleUpdatePassword = (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (newPassword.length < 6 || newPassword !== confirmPassword) {
      setError(t.auth.passwordMismatch);
      return;
    }
    updateAdminPassword(newPassword);
    setPassword(newPassword);
    setNewPassword("");
    setConfirmPassword("");
    setMode("login");
    showToast(t.auth.passwordUpdated, "success");
  };

  return (
    <div className="min-h-screen bg-[#F3F6FB] flex flex-col justify-between p-4 sm:p-6">
      {/* Center Auth Card */}
      <div className="max-w-[540px] w-full mx-auto my-auto py-10">
        <Card className="shadow-lg overflow-hidden">
          {/* Dark Navy Header matching Sidebar */}
          <div className="bg-[#101E36] text-white px-8 py-8">
            <div className="flex items-center gap-2.5 text-xl font-bold">
              <Sparkles className="w-5 h-5 text-[#3B82F6]" />
              <span>Studentkalender & Elevkalender</span>
            </div>
            <p className="text-[13px] text-[#9FB1CF] mt-1.5">{t.auth.subtitle}</p>
          </div>

          <div className="p-8 sm:p-10">
            {mode === "login" && (
              <form onSubmit={handleLogin} className="space-y-6">
                <div>
                  <h1 className="text-2xl font-bold text-[#17243B]">
                    {t.auth.title}
                  </h1>
                </div>

                {error && (
                  <Alert variant="destructive" className="text-xs font-medium">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{error}</span>
                  </Alert>
                )}

                <div>
                  <Label>{t.auth.emailLabel}</Label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-[#52627A] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <Input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="pl-10 py-3"
                      placeholder="admin@studentkalender.no"
                    />
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <Label className="mb-0">{t.auth.passwordLabel}</Label>
                    <button
                      type="button"
                      onClick={() => {
                        setError("");
                        setMode("forgot");
                      }}
                      className="text-[13px] font-semibold text-[#2563EB] hover:underline"
                    >
                      {t.auth.forgotLink}
                    </button>
                  </div>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-[#52627A] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <Input
                      type="password"
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="pl-10 py-3"
                      placeholder="••••••••"
                    />
                  </div>
                </div>

                <Button type="submit" size="lg" className="w-full py-3">
                  {t.auth.signIn}
                </Button>
              </form>
            )}

            {mode === "forgot" && (
              <form onSubmit={handleForgotSubmit} className="space-y-6">
                <div>
                  <h1 className="text-[22px] font-bold text-[#17243B]">
                    {t.auth.forgotTitle}
                  </h1>
                  <p className="text-[13px] text-[#52627A] mt-1.5">
                    {t.auth.forgotSubtitle}
                  </p>
                </div>

                <div>
                  <Label>{t.auth.emailLabel}</Label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-[#52627A] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <Input
                      type="email"
                      required
                      value={resetEmail}
                      onChange={(e) => setResetEmail(e.target.value)}
                      className="pl-10 py-3"
                    />
                  </div>
                </div>

                <Button type="submit" size="lg" className="w-full py-3">
                  {t.auth.sendResetEmail}
                </Button>

                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => setMode("login")}
                  className="w-full text-[13px] text-[#52627A]"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  {t.auth.backToLogin}
                </Button>
              </form>
            )}

            {mode === "emailSent" && (
              <div className="space-y-4 text-center">
                <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto">
                  <CheckCircle2 className="w-6 h-6" />
                </div>
                <div>
                  <h1 className="text-[20px] font-bold text-[#17243B]">
                    {t.auth.emailSentTitle}
                  </h1>
                  <p className="text-[13px] text-[#52627A] mt-1.5 leading-relaxed">
                    {t.auth.emailSentDesc}
                  </p>
                  <p className="text-[13px] font-semibold text-[#17243B] mt-2">
                    {resetEmail}
                  </p>
                </div>

                <Button
                  type="button"
                  size="lg"
                  onClick={() => setMode("resetPassword")}
                  className="w-full py-3"
                >
                  {t.auth.simulateResetLink}
                </Button>

                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => setMode("login")}
                  className="w-full text-xs text-[#71809A]"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  {t.auth.backToLogin}
                </Button>
              </div>
            )}

            {mode === "resetPassword" && (
              <form onSubmit={handleUpdatePassword} className="space-y-4">
                <div className="flex items-center gap-2">
                  <KeyRound className="w-5 h-5 text-[#2563EB]" />
                  <h1 className="text-xl font-bold text-[#17243B]">
                    {t.auth.newPasswordTitle}
                  </h1>
                </div>

                {error && (
                  <Alert variant="destructive" className="text-xs font-medium">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{error}</span>
                  </Alert>
                )}

                <div>
                  <Label>{t.auth.newPasswordLabel}</Label>
                  <Input
                    type="password"
                    required
                    minLength={6}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                  />
                </div>

                <div>
                  <Label>{t.auth.confirmPasswordLabel}</Label>
                  <Input
                    type="password"
                    required
                    minLength={6}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                  />
                </div>

                <Button type="submit" size="lg" className="w-full py-3">
                  {t.auth.updatePassword}
                </Button>
              </form>
            )}
          </div>
        </Card>
      </div>

      <div className="text-center text-xs text-[#71809A] pb-2">
        Studentkalender & Elevkalender · Advertisement CRM Prototype
      </div>
    </div>
  );
}
