import { client } from './client'

export interface Sos {
  sos_id: string
  band_id: string
  instrument_id: string
  min_level: string | null
  starts_at: string
  message: string | null
  status: 'open' | 'filled' | 'done' | 'cancelled' | 'expired'
  accepted_user_id: string | null
  bands: { band_id: string; name: string }
  instrument: { name: string }
  place: { name: string | null; address: string | null; city: string | null } | null
  accepted_user: { user_id: string; username: string; display_name: string | null } | null
  /** Solo en la lista del músico, si se conocen las dos ubicaciones. */
  distance_km?: number | null
}

export const sosApi = {
  /** Los que puede cubrir el músico logueado y los que ya aceptó. */
  listForMe: () => client.get<{ open: Sos[]; accepted: Sos[] }>('/sos').then((r) => r.data),

  listByBand: (bandId: string) => client.get<Sos[]>(`/sos/bands/${bandId}`).then((r) => r.data),

  create: (
    bandId: string,
    dto: { instrument_id: string; min_level?: string; starts_at: string; place_id?: string; message?: string },
  ) => client.post<{ sos: Sos; notified: number }>(`/sos/bands/${bandId}`, dto).then((r) => r.data),

  accept: (sosId: string) =>
    client.post<{ conversation_id: string }>(`/sos/${sosId}/accept`).then((r) => r.data),

  withdraw: (sosId: string) => client.post(`/sos/${sosId}/withdraw`).then((r) => r.data),
  release: (sosId: string) => client.post(`/sos/${sosId}/release`).then((r) => r.data),
  cancel: (sosId: string) => client.post(`/sos/${sosId}/cancel`).then((r) => r.data),
}
