const toNum = (val, fallback = 0) => {
  if (val === null || val === undefined || val === '') return fallback;
  const n = Number(val);
  return Number.isFinite(n) ? n : fallback;
};

const extractArray = (...candidates) => {
  for (let i = 0; i < candidates.length; i++) {
    if (Array.isArray(candidates[i])) return candidates[i];
  }
  return [];
};

/**
 * Normaliza la respuesta de GET /api/meowl/mercado/estado soportando
 * estructuras planas o anidadas para mantener robusta la UI de comercio.
 */
export const normalizeMercadoEstado = (raw) => {
  if (!raw || typeof raw !== 'object') return null;

  const root =
    raw.mercado && typeof raw.mercado === 'object' && !Array.isArray(raw.mercado)
      ? { ...raw, ...raw.mercado }
      : raw;

  const finanzas = root.finanzas || root.jugador || root.cuenta || {};
  const prisionObj =
    root.prision && typeof root.prision === 'object' ? root.prision : {};

  const efectivo = toNum(
    root.efectivo ?? root.saldo ?? root.monedas ?? finanzas.efectivo ?? finanzas.saldo,
    0
  );

  const impuestoPct = toNum(
    root.impuesto_porcentaje ??
      root.impuesto_tienda_porcentaje ??
      root.impuesto_tienda ??
      root.impuesto ??
      root.tasa_impuesto,
    0
  );

  const enPrision = Boolean(
    root.en_prision ??
      root.preso ??
      prisionObj.en_prision ??
      prisionObj.activo ??
      (toNum(root.minutos_prision ?? prisionObj.minutos_restantes, 0) > 0)
  );
  const minutosPrision = toNum(
    root.minutos_prision ?? root.prision_minutos ?? prisionObj.minutos_restantes,
    0
  );

  const paisNombre = String(
    root.pais ?? root.pais_actual ?? root.territorio ?? finanzas.pais ?? 'Salvatierra'
  );

  const oroCantidad = toNum(
    root.oro ??
      root.lingotes_oro ??
      root.cantidad_oro ??
      root.oro_disponible ??
      root.venta_oro?.cantidad ??
      root.venta_oro?.disponibles ??
      finanzas.oro,
    0
  );
  const oroPrecio = toNum(
    root.precio_oro ??
      root.valor_oro ??
      root.venta_oro?.precio_unitario ??
      root.venta_oro?.precio,
    20000
  );

  // 1. Tienda (comprar)
  const rawTienda = extractArray(
    root.tienda,
    root.items_tienda,
    root.catalogo,
    root.comprar?.items,
    root.items
  );
  const tiendaItems = rawTienda
    .filter((it) => it && typeof it === 'object')
    .map((it, idx) => {
      const precioBase = toNum(it.precio_base ?? it.precio_actual ?? it.precio, 0);
      const precioConImpuesto =
        it.precio_con_impuesto !== undefined && it.precio_con_impuesto !== null
          ? toNum(it.precio_con_impuesto, precioBase)
          : it.precio_final !== undefined && it.precio_final !== null
            ? toNum(it.precio_final, precioBase)
            : Math.round(precioBase * (1 + impuestoPct / 100));

      return {
        id: it.id ?? it.item_id ?? idx + 1,
        nombre: String(it.nombre ?? it.item ?? `Artículo #${idx + 1}`),
        descripcion: String(it.descripcion ?? it.efecto ?? ''),
        tipo: String(it.tipo ?? ''),
        precioBase,
        precioFinal: Math.max(0, precioConImpuesto),
      };
    });

  // 2. Vendibles (botín del jugador)
  const rawVendibles = extractArray(
    root.vendibles,
    root.botin,
    root.items_vendibles,
    root.inventario_vendible,
    root.vender?.items
  );
  const vendibles = rawVendibles
    .filter((it) => it && typeof it === 'object')
    .map((it, idx) => {
      const cantidad = toNum(it.cantidad ?? it.stock ?? it.en_mochila ?? it.tienes, 0);
      const precioUnitario = toNum(
        it.precio_venta ?? it.precio_unitario ?? it.precio_hoy ?? it.precio ?? it.valor,
        0
      );
      return {
        key: String(it.clave ?? it.slug ?? it.item ?? it.nombre ?? it.id ?? idx),
        apiItem: it.item ?? it.clave ?? it.nombre ?? it.id,
        nombre: String(it.nombre ?? it.item ?? `Botín #${idx + 1}`),
        cantidad,
        precioUnitario,
      };
    })
    .filter((it) => it.cantidad > 0);

  // 3. Recetas (herrería / crafteo)
  const rawRecetas = extractArray(
    root.recetas,
    root.crafteo,
    root.herreria,
    root.craftear?.recetas
  );
  const recetas = rawRecetas
    .filter((r) => r && typeof r === 'object')
    .map((r, idx) => {
      const rawMats = extractArray(r.materiales, r.ingredientes, r.requisitos);
      const materiales = rawMats.map((m, mIdx) => {
        const necesitas = toNum(m.necesitas ?? m.requerido ?? m.cantidad ?? m.costo, 1);
        const tienes = toNum(m.tienes ?? m.disponible ?? m.en_mochila ?? m.actual, 0);
        return {
          key: `${m.nombre ?? m.item ?? 'mat'}-${mIdx}`,
          nombre: String(m.nombre ?? m.item ?? m.recurso ?? 'Material'),
          necesitas,
          tienes,
          cumple: tienes >= necesitas,
        };
      });

      const costoCoins = toNum(r.costo_coins ?? r.costo ?? r.precio, 0);
      const cumpleCoins = efectivo >= costoCoins;
      const cumpleMats = materiales.every((m) => m.cumple);
      const puedeCraftear =
        r.puede_craftear !== undefined ? Boolean(r.puede_craftear) : cumpleMats && cumpleCoins;

      return {
        key: String(r.clave ?? r.id ?? r.receta ?? r.nombre ?? idx),
        apiReceta: r.receta ?? r.clave ?? r.id ?? r.nombre,
        nombre: String(r.nombre ?? r.resultado ?? r.receta ?? `Receta #${idx + 1}`),
        descripcion: String(r.descripcion ?? r.efecto ?? ''),
        costoCoins,
        materiales,
        puedeCraftear,
      };
    });

  return {
    efectivo,
    impuestoPct,
    paisNombre,
    enPrision,
    minutosPrision,
    oroCantidad,
    oroPrecio,
    tiendaItems,
    vendibles,
    recetas,
  };
};

export const calcBuySummary = (item, qty, efectivo, impuestoPct) => {
  const safeQty = Math.max(1, Math.floor(Number(qty) || 1));
  const subtotal = Math.round((item?.precioBase || 0) * safeQty);
  const totalWithTax = Math.round((item?.precioFinal || 0) * safeQty);
  const impuesto = Math.max(0, totalWithTax - subtotal);
  const finalTotal =
    totalWithTax > 0 ? totalWithTax : Math.round(subtotal * (1 + (impuestoPct || 0) / 100));
  return {
    qty: safeQty,
    subtotal,
    impuesto,
    total: finalTotal,
    restante: efectivo - finalTotal,
    canAfford: efectivo >= finalTotal,
  };
};

export const formatAuctionTimeLeft = (tiempoFin) => {
  if (!tiempoFin) return 'Activa';
  const rawNum = Number(tiempoFin);
  const endMs = Number.isFinite(rawNum)
    ? rawNum > 1e12
      ? rawNum
      : rawNum * 1000
    : Date.parse(tiempoFin);
  if (!Number.isFinite(endMs)) return 'Activa';
  const diffSec = Math.max(0, Math.floor((endMs - Date.now()) / 1000));
  if (diffSec === 0) return 'Por cerrar';
  const hrs = Math.floor(diffSec / 3600);
  const mins = Math.floor((diffSec % 3600) / 60);
  return hrs > 0 ? `${hrs}h ${mins}m` : `${mins}m`;
};
