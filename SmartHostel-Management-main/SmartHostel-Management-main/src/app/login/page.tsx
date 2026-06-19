// app/login/page.tsx
"use client";

import Navbar from "../components/Navbar";
import AuthForm from "../components/AuthForm";

export default function LoginPage() {
  return (
    <>
      <Navbar />
      <main className="min-h-[90vh] flex flex-col justify-center items-center py-10 bg-background">
        <AuthForm isRegister={false} />
      </main>
    </>
  );
}