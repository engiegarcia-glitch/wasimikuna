import { useEffect, useState, useCallback } from "react"

export interface UbigeoData {
  departamento: string
  provincia: string
  distrito: string
  nombre: string
}

interface CachedUbigeoData {
  departamentos: UbigeoData[]
  provincias: Map<string, UbigeoData[]>
  distritos: Map<string, UbigeoData[]>
  rawData: UbigeoData[]
}

let cachedData: CachedUbigeoData | null = null

export function useUbigeo() {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [departamentos, setDepartamentos] = useState<Array<{ codigo: string; nombre: string }>>([])
  const [provincias, setProvincias] = useState<Array<{ codigo: string; nombre: string }>>([])
  const [distritos, setDistritos] = useState<Array<{ codigo: string; nombre: string }>>([])

  // Cargar datos inicialmente
  useEffect(() => {
    const loadData = async () => {
      if (cachedData) {
        // Usar datos cacheados
        const depts = cachedData.rawData
          .filter((item) => item.provincia === "00" && item.distrito === "00")
          .map((item) => ({ codigo: item.departamento, nombre: item.nombre }))

        const uniqueDepts = Array.from(new Map(depts.map((item) => [item.codigo, item])).values())
        setDepartamentos(uniqueDepts)
        return
      }

      try {
        setLoading(true)
        const response = await fetch("https://cdn.jsdelivr.net/npm/ubigeo-peru@2.0.2/src/ubigeo-inei.json")
        if (!response.ok) throw new Error("No se pudo cargar los datos UBIGEO")

        const data: UbigeoData[] = await response.json()

        // Cachear los datos
        cachedData = {
          departamentos: [],
          provincias: new Map(),
          distritos: new Map(),
          rawData: data,
        }

        // Extraer departamentos únicos (donde provincia=00 y distrito=00)
        const depts = data
          .filter((item) => item.provincia === "00" && item.distrito === "00")
          .map((item) => ({ codigo: item.departamento, nombre: item.nombre }))

        const uniqueDepts = Array.from(new Map(depts.map((item) => [item.codigo, item])).values())
        setDepartamentos(uniqueDepts)
        setError(null)
      } catch (err) {
        setError(err instanceof Error ? err.message : "Error desconocido")
        setDepartamentos([])
      } finally {
        setLoading(false)
      }
    }

    loadData()
  }, [])

  // Obtener provincias para un departamento
  const getProvincias = useCallback((deptCodigo: string) => {
    if (!cachedData) return []

    // Usar caché si disponible
    if (cachedData.provincias.has(deptCodigo)) {
      const provs = cachedData.provincias.get(deptCodigo) || []
      return provs
        .filter((item) => item.distrito === "00")
        .map((item) => ({ codigo: item.provincia, nombre: item.nombre }))
        .filter((item, index, arr) => arr.findIndex((a) => a.codigo === item.codigo) === index)
    }

    // Filtrar provincias: mismo departamento, provincia != 00, distrito = 00
    const provs = cachedData.rawData.filter(
      (item) => item.departamento === deptCodigo && item.provincia !== "00" && item.distrito === "00"
    )

    cachedData.provincias.set(deptCodigo, provs)

    return provs
      .map((item) => ({ codigo: item.provincia, nombre: item.nombre }))
      .filter((item, index, arr) => arr.findIndex((a) => a.codigo === item.codigo) === index)
  }, [])

  // Obtener distritos para un departamento y provincia
  const getDistritos = useCallback((deptCodigo: string, provCodigo: string) => {
    if (!cachedData) return []

    const key = `${deptCodigo}-${provCodigo}`

    // Usar caché si disponible
    if (cachedData.distritos.has(key)) {
      const dists = cachedData.distritos.get(key) || []
      return dists.map((item) => ({ codigo: item.distrito, nombre: item.nombre }))
    }

    // Filtrar distritos: mismo departamento, provincia y distrito != 00
    const dists = cachedData.rawData.filter(
      (item) => item.departamento === deptCodigo && item.provincia === provCodigo && item.distrito !== "00"
    )

    cachedData.distritos.set(key, dists)

    return dists
      .map((item) => ({ codigo: item.distrito, nombre: item.nombre }))
      .filter((item, index, arr) => arr.findIndex((a) => a.codigo === item.codigo) === index)
  }, [])

  return {
    loading,
    error,
    departamentos,
    provincias,
    distritos,
    getProvincias,
    getDistritos,
  }
}
