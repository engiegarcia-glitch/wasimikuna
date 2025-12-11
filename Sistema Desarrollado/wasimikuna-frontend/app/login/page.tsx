"use client"

import type React from "react"

import { useState } from "react"
import Image from "next/image"
import { useAuth } from "@/contexts/auth-context"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"

export default function LoginPage() {
  const [username, setUsername] = useState("")
  const [password, setPassword] = useState("")
  const [loading, setLoading] = useState(false)
  const { login } = useAuth()

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    try {
      await login(username, password)
    } catch (error) {
      // Error is handled in the login function
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex bg-white">
      {/* Left side - Login Form (1/3) */}
      <div className="w-full md:w-1/3 flex items-center justify-center p-4 md:p-8">
        <div className="w-full max-w-sm">
          <div className="space-y-4 mb-8">
            <div className="flex justify-start">
              <Image
                src="/logo.jpg"
                alt="Wasimikuna Logo"
                width={180}
                height={60}
                priority
              />
            </div>
            <div>
              <h1 className="text-3xl font-bold text-black">Iniciar Sesión</h1>
            </div>
          </div>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="username">Usuario</Label>
              <Input
                id="username"
                type="text"
                placeholder="Ingrese su usuario"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
                disabled={loading}
                className="h-11"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">Contraseña</Label>
              <Input
                id="password"
                type="password"
                placeholder="Ingrese su contraseña"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                disabled={loading}
                className="h-11"
              />
            </div>
            <Button
              type="submit"
              className="w-full h-11 font-medium"
              disabled={loading}
            >
              {loading ? "Ingresando..." : "Ingresar"}
            </Button>
          </form>
        </div>
      </div>

      {/* Right side - Image (2/3) */}
      <div className="hidden md:flex md:w-2/3 items-center justify-center p-8 relative overflow-hidden">
        <Image
          src="/fondo.jpg"
          alt="Wasimikuna Background"
          fill
          className="object-cover"
          priority
        />
      </div>
    </div>
  )
}
