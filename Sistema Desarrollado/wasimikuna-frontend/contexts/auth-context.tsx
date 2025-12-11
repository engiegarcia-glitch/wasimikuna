"use client"

import type React from "react"
import { createContext, useContext, useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { useToast } from "@/hooks/use-toast"
import { usuariosAPI } from "@/lib/api"

interface RolInfo {
  rolId: number
  nombre: string
  descripcion: string
  nivelAcceso: number
}

interface Usuario {
  usuarioId: number
  username: string
  email: string
  rol: RolInfo
  estado: number
  fotoMimeType?: string
  fotoNombre?: string
  ultimoAcceso?: string
  intentosFallidos?: number
  fechaCreacion?: string
}

interface AuthContextType {
  user: Usuario | null
  loading: boolean
  login: (username: string, password: string) => Promise<void>
  logout: () => void
  isAuthenticated: boolean
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<Usuario | null>(null)
  const [loading, setLoading] = useState(true)
  const router = useRouter()
  const { toast } = useToast()

  // Check for stored user on mount
  useEffect(() => {
    const storedUser = localStorage.getItem("wasimikuna_user")
    if (storedUser) {
      try {
        setUser(JSON.parse(storedUser))
      } catch (error) {
        localStorage.removeItem("wasimikuna_user")
      }
    }
    setLoading(false)
  }, [])
  const login = async (username: string, password: string) => {
    try {
      const data = await usuariosAPI.login(username, password)

      if (!data.success) {
        throw new Error(data.message || "Credenciales inválidas")
      }

      const userData: Usuario = data.usuario

      // Store user in localStorage
      localStorage.setItem("wasimikuna_user", JSON.stringify(userData))
      setUser(userData)

      toast({
        title: "Bienvenido",
        description: `Hola, ${userData.username}`,
      })

      router.push("/")
    } catch (error) {
      toast({
        title: "Error de autenticación",
        description: error instanceof Error ? error.message : "Usuario o contraseña incorrectos",
        variant: "destructive",
      })
      throw error
    }
  }

  const logout = () => {
    localStorage.removeItem("wasimikuna_user")
    setUser(null)
    router.push("/login")
    toast({
      title: "Sesión cerrada",
      description: "Has cerrado sesión exitosamente",
    })
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        login,
        logout,
        isAuthenticated: !!user,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (context === undefined) {
    throw new Error("useAuth debe ser usado dentro de AuthProvider")
  }
  return context
}
