"use client"


import { useAuth } from "@/contexts/auth-context";
import { redirect } from "next/navigation";

export default function HomePage() {
  const {user} = useAuth();
  if(user){
    redirect("/dashboard");
  }
}