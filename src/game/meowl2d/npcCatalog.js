/**
 * Catálogo reutilizable de NPCs para el sistema de diálogos estilo Pokémon.
 * Preparado para crecer con los NPCs de los próximos edificios de Fase 1.
 */
export const NPC_CATALOG = {
  npc_guardia: {
    id: 'npc_guardia',
    name: 'Guardia del Casino',
    role: 'Casino Clandestino',
    accentClass: 'text-portal-danger',
    greeting:
      'Alto ahí, viajero. Estamos afinando las ruletas y mesas de póker clandestinas. Regresa en la próxima actualización cuando abramos las puertas.',
    actions: [{ id: 'close', label: 'Entendido', icon: 'check', variant: 'secondary' }],
  },
  npc_mercader: {
    id: 'npc_mercader',
    name: 'Don Aurelio',
    role: 'Tienda del Mercader',
    accentClass: 'text-portal-accent',
    greeting:
      '¡Bienvenido al tianguis nocturno! Tengo mercancía fresca recién bajada del camión con el impuesto territorial ya calculado. ¿Qué te empaco?',
    actions: [
      {
        id: 'trade:comprar',
        label: 'Comprar ítems',
        icon: 'shopping_bag',
        variant: 'primary',
      },
      { id: 'close', label: 'Salir', icon: 'close', variant: 'secondary' },
    ],
  },
  npc_perista: {
    id: 'npc_perista',
    name: 'La Sombra',
    role: 'Perista Clandestino',
    accentClass: 'text-portal-success',
    greeting:
      'No pregunto de dónde salió tu botín, solo pago rápido en efectivo. También recibo lingotes de oro puro a tarifa fija.',
    actions: [
      {
        id: 'trade:vender_botin',
        label: 'Vender botín',
        icon: 'sell',
        variant: 'primary',
      },
      {
        id: 'trade:vender_oro',
        label: 'Vender Oro',
        icon: 'diamond',
        variant: 'gold',
      },
      { id: 'close', label: 'Salir', icon: 'close', variant: 'secondary' },
    ],
  },
  npc_herrero: {
    id: 'npc_herrero',
    name: 'Maestro Tizón',
    role: 'Mesa de Trabajo · Herrería',
    accentClass: 'text-amber-300',
    greeting:
      'La fragua está al rojo vivo. Trae tus materiales en la mochila y forjamos herramientas o equipo al instante.',
    actions: [
      {
        id: 'trade:craftear',
        label: 'Craftear / Forjar',
        icon: 'handyman',
        variant: 'primary',
      },
      { id: 'close', label: 'Salir', icon: 'close', variant: 'secondary' },
    ],
  },
  npc_subastador: {
    id: 'npc_subastador',
    name: 'Pregonero Vex',
    role: 'Puesto de Subastas',
    accentClass: 'text-amber-300',
    greeting:
      '¡A la una, a las dos...! Aquí puedes consultar las subastas activas del reino en tiempo real. Pujar y subastar desde aquí llega en la Fase 2 Online.',
    actions: [
      {
        id: 'trade:subastas',
        label: 'Ver subastas activas',
        icon: 'gavel',
        variant: 'primary',
      },
      { id: 'close', label: 'Salir', icon: 'close', variant: 'secondary' },
    ],
  },
};

export const getNpcDefinition = (npcId) => NPC_CATALOG[npcId] || null;
export const isNpcDialogId = (id) => Boolean(id && NPC_CATALOG[id]);
