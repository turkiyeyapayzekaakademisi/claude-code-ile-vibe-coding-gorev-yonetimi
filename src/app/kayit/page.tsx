import type { Metadata } from "next";
import AuthForm from "@/components/AuthForm";
import AuthLayout from "@/components/AuthLayout";

export const metadata: Metadata = { title: "Kayıt ol — Görev Yönetimi" };

export default function SignupPage() {
  return (
    <AuthLayout title="Kayıt ol" description="E-posta ve şifrenizle yeni bir hesap oluşturun.">
      <AuthForm mode="signup" />
    </AuthLayout>
  );
}
