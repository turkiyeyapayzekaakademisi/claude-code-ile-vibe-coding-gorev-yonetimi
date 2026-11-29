import type { Metadata } from "next";
import AuthForm from "@/components/AuthForm";
import AuthLayout from "@/components/AuthLayout";

export const metadata: Metadata = { title: "Giriş yap — Görev Yönetimi" };

export default function LoginPage() {
  return (
    <AuthLayout title="Giriş yap" description="Görevlerinize ulaşmak için hesabınıza giriş yapın.">
      <AuthForm mode="login" />
    </AuthLayout>
  );
}
