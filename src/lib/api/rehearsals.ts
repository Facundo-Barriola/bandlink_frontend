import { client } from './client'

export interface AvailabilitySlot {
  /** 0 = domingo */
  day_of_week: number
  /** Minutos desde las 00:00 */
  start_minute: number
  end_minute: number
}

export interface Availability {
  slots: AvailabilitySlot[]
  place: { place_id: string; name: string | null; city: string | null; lat: number | null; lng: number | null } | null
}

export interface RehearsalOption {
  option_id: string
  room_id: string
  /** Hora de pared, igual que las reservas: mostrar con formatBooking* */
  starts_at: string
  ends_at: string
  price: string
  avg_distance_km: number | null
  available_user_ids: string[]
  votes: number
  rehearsal_rooms: { name: string; studios: { studio_id: string; name: string } }
}

export type RehearsalStatus = 'voting' | 'booked' | 'no_agreement' | 'unavailable' | 'cancelled'

export interface RehearsalPlan {
  plan_id: string
  created_by: string
  duration_minutes: number
  status: RehearsalStatus
  closes_at: string
  created_at: string
  bookings: { booking_id: string; room_id: string; starts_at: string; status: string } | null
  rehearsal_options: RehearsalOption[]
  responded_user_ids: string[]
  /** null si todavía no votó */
  my_option_ids: string[] | null
}

export interface RehearsalOverview {
  members: { user_id: string; username: string; display_name: string | null; has_availability: boolean }[]
  votes_needed: number
  plans: RehearsalPlan[]
}

export const rehearsalsApi = {
  getAvailability: () => client.get<Availability>('/rehearsals/availability').then((r) => r.data),

  updateAvailability: (dto: { slots: AvailabilitySlot[]; place_id?: string | null }) =>
    client.put<Availability>('/rehearsals/availability', dto).then((r) => r.data),

  getOverview: (bandId: string) =>
    client.get<RehearsalOverview>(`/rehearsals/bands/${bandId}`).then((r) => r.data),

  createPlan: (bandId: string, dto: { duration_minutes: number; days: number; max_hourly_price?: number }) =>
    client.post(`/rehearsals/bands/${bandId}/plans`, dto).then((r) => r.data),

  /** Vacío = ninguna me sirve. El último voto cierra la votación. */
  respond: (planId: string, optionIds: string[]) =>
    client
      .put<{ status: RehearsalStatus }>(`/rehearsals/plans/${planId}/response`, { option_ids: optionIds })
      .then((r) => r.data),

  closeNow: (planId: string) =>
    client.post<{ status: RehearsalStatus }>(`/rehearsals/plans/${planId}/close`).then((r) => r.data),

  cancel: (planId: string) => client.post(`/rehearsals/plans/${planId}/cancel`).then((r) => r.data),
}
