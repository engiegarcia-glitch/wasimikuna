"use client"

import { useEffect, useState } from "react"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { useUbigeo } from "@/hooks/use-ubigeo"

interface UbigeoSelectorProps {
  departamento: string
  provincia: string
  distrito: string
  onDepartamentoChange: (value: string) => void
  onProvinciaChange: (value: string) => void
  onDistritoChange: (value: string) => void
}

export function UbigeoSelector({
  departamento,
  provincia,
  distrito,
  onDepartamentoChange,
  onProvinciaChange,
  onDistritoChange,
}: UbigeoSelectorProps) {
  const { loading, error, departamentos, getProvincias, getDistritos } = useUbigeo()
  const [provinciasList, setProvinciasList] = useState<Array<{ codigo: string; nombre: string }>>([])
  const [distritosList, setDistritosList] = useState<Array<{ codigo: string; nombre: string }>>([])
  const [loadingProvincias, setLoadingProvincias] = useState(false)
  const [loadingDistritos, setLoadingDistritos] = useState(false)

  // Actualizar provincias cuando cambia departamento
  useEffect(() => {
    if (departamento) {
      setLoadingProvincias(true)
      // Encontrar el código del departamento basado en el nombre (comparar en mayúsculas)
      const deptCode = departamentos.find((d) => d.nombre.toUpperCase() === departamento.toUpperCase())?.codigo
      if (deptCode) {
        const provs = getProvincias(deptCode)
        setProvinciasList(provs)
      }
      setLoadingProvincias(false)
    } else {
      setProvinciasList([])
      setDistritosList([])
      if (provincia) onProvinciaChange("")
      if (distrito) onDistritoChange("")
    }
  }, [departamento, getProvincias, departamentos])

  // Actualizar distritos cuando cambia provincia
  useEffect(() => {
    if (departamento && provincia) {
      setLoadingDistritos(true)
      // Encontrar los códigos basados en los nombres (comparar en mayúsculas)
      const deptCode = departamentos.find((d) => d.nombre.toUpperCase() === departamento.toUpperCase())?.codigo
      const provCode = provinciasList.find((p) => p.nombre.toUpperCase() === provincia.toUpperCase())?.codigo
      if (deptCode && provCode) {
        const dists = getDistritos(deptCode, provCode)
        setDistritosList(dists)
      }
      setLoadingDistritos(false)
    } else {
      setDistritosList([])
    }
  }, [departamento, provincia, getDistritos, departamentos, provinciasList])

  if (error) {
    return <div className="text-red-500 text-sm">Error cargando ubicaciones: {error}</div>
  }

  return (
    <div className="grid grid-cols-3 gap-4 w-full">
      <div className="space-y-2 min-w-0">
        <Label htmlFor="departamento">Departamento</Label>
        <Select value={departamento} onValueChange={onDepartamentoChange} disabled={loading}>
          <SelectTrigger id="departamento" className="w-full">
            <SelectValue placeholder={loading ? "Cargando..." : "Selecciona departamento"} />
          </SelectTrigger>
          <SelectContent className="w-full">
            {departamentos.map((dept) => (
              <SelectItem key={dept.codigo} value={dept.nombre.toUpperCase()}>
                {dept.nombre.toUpperCase()}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-2 min-w-0">
        <Label htmlFor="provincia">Provincia</Label>
        <Select value={provincia} onValueChange={onProvinciaChange} disabled={!departamento || loadingProvincias}>
          <SelectTrigger id="provincia" className="w-full">
            <SelectValue placeholder={loadingProvincias ? "Cargando..." : "Selecciona provincia"} />
          </SelectTrigger>
          <SelectContent className="w-full">
            {provinciasList.map((prov) => (
              <SelectItem key={prov.codigo} value={prov.nombre.toUpperCase()}>
                {prov.nombre.toUpperCase()}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-2 min-w-0">
        <Label htmlFor="distrito">Distrito</Label>
        <Select value={distrito} onValueChange={onDistritoChange} disabled={!provincia || loadingDistritos}>
          <SelectTrigger id="distrito" className="w-full">
            <SelectValue placeholder={loadingDistritos ? "Cargando..." : "Selecciona distrito"} />
          </SelectTrigger>
          <SelectContent className="w-full">
            {distritosList.map((dist) => (
              <SelectItem key={dist.codigo} value={dist.nombre.toUpperCase()}>
                {dist.nombre.toUpperCase()}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
    </div>
  )
}
