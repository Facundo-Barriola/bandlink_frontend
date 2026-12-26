import Link from 'next/link'

export const metadata = { title: 'Ayuda · BandLink' }

const SUPPORT_EMAIL = process.env.NEXT_PUBLIC_SUPPORT_EMAIL

/** RNF 3.8 — Documentación en línea: guía rápida y preguntas frecuentes. */

const quickStart: { role: string; steps: string[] }[] = [
  {
    role: 'Si sos músico',
    steps: [
      'Registrate eligiendo "Músico" y completá tu perfil: instrumentos, nivel de experiencia, géneros y ubicación.',
      'Entrá a Descubrir para buscar músicos, bandas, salas y eventos. Usá los filtros por instrumento y nivel.',
      'Enviá solicitudes de conexión. Cuando te acepten, ya pueden chatear desde Inbox.',
      'Creá tu banda desde tu perfil o en Bandas, invitá a tus conexiones y publicá búsquedas de integrantes.',
      'Reservá una sala desde su perfil: elegí sala, día y horario, confirmá y pagá con Mercado Pago.',
      'Creá eventos o sumate a los de otros desde Mis eventos.',
    ],
  },
  {
    role: 'Si tenés una sala de ensayo',
    steps: [
      'Registrate eligiendo "Sala de ensayo" y completá el asistente: datos del estudio, ubicación, salas y equipamiento.',
      'En cada sala definí los horarios disponibles y el precio por hora. Usá los bloqueos para cerrar días puntuales.',
      'Conectá tu cuenta de Mercado Pago para cobrar las reservas online.',
      'Desde Reservas gestioná las reservas activas, el historial y las cancelaciones.',
      'Respondé los mensajes de los músicos con reserva activa desde Inbox.',
    ],
  },
]

const faq: { topic: string; items: { q: string; a: string }[] }[] = [
  {
    topic: 'Cuenta y perfil',
    items: [
      { q: '¿Cómo edito mi perfil?', a: 'Abrí el menú de tu avatar → Mi Perfil y tocá "Editar perfil". Las salas lo hacen desde Mi Estudio.' },
      { q: '¿Cómo muestro mi música?', a: 'Editá tu perfil (o tu banda, si sos el dueño) y pegá un link de Spotify de un artista, álbum, canción o playlist. No hace falta conectar tu cuenta.' },
      { q: 'Me olvidé la contraseña', a: 'En la pantalla de inicio de sesión tocá "¿Olvidaste tu contraseña?". Te llega un mail con un enlace que vence después de un tiempo.' },
      { q: '¿Cómo cambio mi contraseña?', a: 'Desde Configuración → Cambiar contraseña. Te va a pedir la actual y la nueva.' },
      { q: '¿Cómo elimino mi cuenta?', a: 'Desde Configuración → Eliminar cuenta. Se borran tus datos y se cierra la sesión. Si tenés reservas activas, primero hay que cancelarlas. No se puede deshacer.' },
    ],
  },
  {
    topic: 'Conexiones y bandas',
    items: [
      { q: '¿Para qué sirven las conexiones?', a: 'Conectarte con otro músico te permite chatear con él e invitarlo a tus bandas.' },
      { q: '¿Qué pasa con las solicitudes que ya respondí?', a: 'Quedan en Solicitudes → Gestionadas. Si querés ordenarte, podés archivarlas y las vas a ver en Archivadas.' },
      { q: '¿A quién puedo invitar a mi banda?', a: 'Solo a músicos con los que ya estás conectado. Para sumar a alguien nuevo, publicá una búsqueda de integrantes.' },
      { q: '¿Cómo funciona el ensayo inteligente?', a: 'Cada integrante carga su disponibilidad semanal. Desde la banda → Ensayo inteligente buscamos turnos con sala libre en los que pueda la mayoría, la banda vota y el ganador se reserva solo, a nombre de quien lo propuso. Se paga en la sala.' },
      { q: '¿Qué es un SOS músico?', a: 'Si se cae alguien para una fecha, el dueño o un administrador pide un reemplazo desde la banda. Avisamos a músicos de ese instrumento y el primero que acepta entra al chat de la banda hasta el día siguiente.' },
      { q: '¿Puedo salir de una banda?', a: 'Sí, desde el perfil de la banda. Si sos el dueño, primero transferila a otro integrante (el ícono de la corona) o disolvela.' },
    ],
  },
  {
    topic: 'Reservas y pagos',
    items: [
      { q: '¿Cómo hago una reserva?', a: 'Entrá al perfil de la sala, elegí la sala, el día y el horario libre, y confirmá. El horario queda reservado 10 minutos mientras completás la reserva y el pago.' },
      { q: '¿Cómo pago?', a: 'Con Mercado Pago, si la sala tiene los pagos online activados. El dinero va directo a la sala.' },
      { q: '¿Puedo cambiar el horario?', a: 'Sí, desde Reservas → Reprogramar, siempre que el nuevo horario esté disponible.' },
      { q: '¿Y si cancelo?', a: 'Podés cancelar desde Reservas. Si pagaste online y cancelás con la anticipación mínima (la ves al cancelar), el reembolso es automático. Si cancela la sala, se te reembolsa siempre.' },
      { q: '¿Dónde está mi comprobante?', a: 'En Reservas, en el detalle de una reserva paga, tocá "Descargar comprobante".' },
    ],
  },
  {
    topic: 'Eventos',
    items: [
      { q: '¿Puedo ver eventos sin tener cuenta?', a: 'Sí, los públicos. Para confirmar asistencia o guardarlos hay que iniciar sesión.' },
      { q: '¿Cómo cargo el lugar de un evento?', a: 'En el formulario del evento podés escribir la dirección o tocar "Mapa" y marcar el punto exacto. Podés ponerle un nombre al lugar (por ejemplo, el nombre del bar).' },
      { q: '¿Qué es un evento privado?', a: 'Solo lo ven las personas que invitás. Después de crearlo podés elegir a quién invitar.' },
      { q: '¿Qué pasa si se llena el aforo?', a: 'Nadie más puede confirmar asistencia. Si no cargás un aforo, el evento no tiene límite.' },
      { q: '¿Puedo agregar un evento a mi calendario?', a: 'Sí, desde el detalle del evento descargás el archivo .ics, que funciona con Google Calendar, Outlook y el calendario del celular.' },
    ],
  },
  {
    topic: 'Mapa y notificaciones',
    items: [
      { q: '¿Cómo veo qué hay cerca?', a: 'Entrá al mapa desde el inicio o desde Descubrir, permití el acceso a tu ubicación y elegí el radio de búsqueda (hasta 30 km).' },
      { q: '¿Otros ven mi ubicación exacta?', a: 'Solo aparecés en el mapa si activás "Compartir mi ubicación" en Configuración, y podés dejar de compartirla cuando quieras.' },
      { q: '¿Qué notificaciones recibo?', a: 'Solicitudes de conexión, invitaciones, mensajes nuevos, cambios en reservas, recordatorios de eventos o ensayos y eventos nuevos de quienes seguís o de tus géneros.' },
    ],
  },
]

export default function AyudaPage() {
  return (
    <div className="min-h-screen bg-gray-100 px-4 py-10">
      <article className="max-w-3xl mx-auto flex flex-col gap-6">
        <header className="bg-white rounded-2xl shadow-sm p-8">
          <h1 className="text-2xl font-bold text-[#65558F]">Centro de ayuda</h1>
          <p className="text-sm text-gray-500 mt-1">Guía rápida y preguntas frecuentes para usar BandLink™.</p>
          <nav className="flex flex-wrap gap-2 mt-4">
            <a href="#guia" className="text-xs font-semibold px-3 py-1.5 rounded-full bg-[#65558F1A] text-[#65558F]">Guía rápida</a>
            {faq.map((t) => (
              <a key={t.topic} href={`#${slug(t.topic)}`} className="text-xs font-semibold px-3 py-1.5 rounded-full bg-[#65558F1A] text-[#65558F]">
                {t.topic}
              </a>
            ))}
          </nav>
        </header>

        <section id="guia" className="bg-white rounded-2xl shadow-sm p-8 flex flex-col gap-6 scroll-mt-6">
          <h2 className="text-lg font-bold text-gray-900">Guía rápida</h2>
          <div className="grid md:grid-cols-2 gap-6">
            {quickStart.map((g) => (
              <div key={g.role}>
                <h3 className="text-sm font-bold text-[#65558F] mb-2">{g.role}</h3>
                <ol className="list-decimal pl-5 flex flex-col gap-1.5 text-sm text-gray-700 leading-relaxed">
                  {g.steps.map((s) => <li key={s}>{s}</li>)}
                </ol>
              </div>
            ))}
          </div>
        </section>

        {faq.map((t) => (
          <section key={t.topic} id={slug(t.topic)} className="bg-white rounded-2xl shadow-sm p-8 flex flex-col gap-3 scroll-mt-6">
            <h2 className="text-lg font-bold text-gray-900">{t.topic}</h2>
            <div className="divide-y divide-gray-100">
              {t.items.map((it) => (
                <details key={it.q} className="group py-3">
                  <summary className="cursor-pointer list-none flex items-center justify-between gap-4 text-sm font-semibold text-gray-800">
                    {it.q}
                    <span className="text-[#65558F] transition-transform group-open:rotate-45 text-lg leading-none">+</span>
                  </summary>
                  <p className="text-sm text-gray-600 mt-2 leading-relaxed">{it.a}</p>
                </details>
              ))}
            </div>
          </section>
        ))}

        <footer className="text-sm text-gray-500 text-center">
          {SUPPORT_EMAIL && (
            <>
              ¿No encontraste lo que buscabas? Escribinos a{' '}
              <a href={`mailto:${SUPPORT_EMAIL}`} className="font-semibold text-[#65558F] underline">{SUPPORT_EMAIL}</a>
              {' · '}
            </>
          )}
          <Link href="/dashboard" className="font-semibold text-[#65558F] underline">Volver a BandLink</Link>
        </footer>
      </article>
    </div>
  )
}

function slug(s: string) {
  return s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-')
}
