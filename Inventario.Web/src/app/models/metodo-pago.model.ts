export interface MetodoPago {
  id: number;
  nombre: string;
  descripcion: string | null;
  esEfectivo: boolean;
  activo: boolean;
  fechaCreacion: string;
}