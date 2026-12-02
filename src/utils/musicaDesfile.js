import { MUSICA_DESFILE } from './portadas';

// Mezclador de música continua para el desfile:
// - Usa las pistas reales del proyecto (pasarela / lounge), normalizadas a -16 LUFS.
// - Cambia de pista con crossfade equal-power al cambiar el estilo de prenda,
//   pausando la pista saliente al llegar a volumen 0 para retomar sin reinicios bruscos.
// - Realza suavemente el volumen durante la fase 'pose' cuando la modelo luce la prenda.

const VOLUMEN_FASE = {
    sale: 0.36,
    pose: 0.5,
    entra: 0.3,
};

const DURACION_CROSSFADE_MS = 2800;
const DURACION_FADE_IN_MS = 1200;
const DURACION_FADE_OUT_MS = 600;
const DURACION_MOD_FASE_MS = 900;

let estado = null;

const clamp01 = (v) => Math.max(0, Math.min(1, v));

const obtenerVolumenFase = (fase) => VOLUMEN_FASE[fase] ?? VOLUMEN_FASE.sale;

const soportaControlVolumen = (audio) => {
    if (!audio) return false;
    try {
        audio.volume = 0.5;
        const cambia = Math.abs(audio.volume - 0.5) < 0.05;
        audio.volume = cambia ? 0 : 1;
        return cambia;
    } catch {
        return false;
    }
};

const crearPista = (src) => {
    if (typeof window === 'undefined' || typeof window.Audio !== 'function') return null;
    try {
        const audio = new window.Audio(src);
        audio.loop = true;
        audio.preload = 'none';
        if ('playsInline' in audio) audio.playsInline = true;
        return audio;
    } catch {
        return null;
    }
};

const asegurarMotor = () => {
    if (estado) return estado;
    const pistas = {};
    let soportaVolumen = null;
    for (const [clave, url] of Object.entries(MUSICA_DESFILE)) {
        const pista = crearPista(url);
        if (pista && soportaVolumen === null) {
            soportaVolumen = soportaControlVolumen(pista);
        } else if (pista && soportaVolumen) {
            pista.volume = 0;
        }
        pistas[clave] = pista;
    }
    estado = {
        pistas,
        soportaVolumen: soportaVolumen !== false,
        activo: false,
        ambienteActual: null,
        faseActual: 'sale',
        rafId: 0,
        vol: Object.fromEntries(Object.keys(MUSICA_DESFILE).map((k) => [k, 0])),
    };
    return estado;
};

const cancelarAnimacion = (motor) => {
    if (motor?.rafId && typeof window !== 'undefined' && window.cancelAnimationFrame) {
        window.cancelAnimationFrame(motor.rafId);
        motor.rafId = 0;
    }
};

const reproducirSeguro = (audio) => {
    if (!audio) return;
    try {
        const res = audio.play?.();
        if (res && typeof res.catch === 'function') res.catch(() => {});
    } catch {
        // Ignorar bloqueos de reproducción automática en entornos sin interacción
    }
};

const animarVolumenes = (objetivos, duracionMs, alCompletar) => {
    const motor = asegurarMotor();
    cancelarAnimacion(motor);

    const inicioVol = { ...motor.vol };
    const t0 = typeof performance !== 'undefined' ? performance.now() : Date.now();
    const raf = typeof window !== 'undefined' && window.requestAnimationFrame
        ? window.requestAnimationFrame
        : null;

    if (!raf || duracionMs <= 0) {
        for (const [clave, target] of Object.entries(objetivos)) {
            const v = clamp01(target);
            motor.vol[clave] = v;
            if (motor.pistas[clave]) motor.pistas[clave].volume = v;
        }
        alCompletar?.(motor);
        return;
    }

    const paso = (ahora) => {
        const progreso = clamp01((ahora - t0) / duracionMs);
        // Curva equal-power (seno/coseno) para evitar caídas o saltos de energía al mezclar
        const angulo = progreso * (Math.PI / 2);
        const factorSube = Math.sin(angulo);
        const factorBaja = Math.cos(angulo);

        for (const clave of Object.keys(motor.pistas)) {
            const v0 = inicioVol[clave] ?? 0;
            const v1 = objetivos[clave] ?? 0;
            const v = v1 >= v0
                ? v0 + (v1 - v0) * factorSube
                : v1 + (v0 - v1) * factorBaja;
            const clamped = clamp01(v);
            motor.vol[clave] = clamped;
            if (motor.pistas[clave]) motor.pistas[clave].volume = clamped;
        }

        if (progreso < 1) {
            motor.rafId = raf(paso);
        } else {
            motor.rafId = 0;
            alCompletar?.(motor);
        }
    };

    motor.rafId = raf(paso);
};

const construirObjetivos = (pistas, ambienteActivo, volumen) => {
    const obj = {};
    for (const clave of Object.keys(pistas)) {
        obj[clave] = clave === ambienteActivo ? volumen : 0;
    }
    return obj;
};

/**
 * Inicia la música del desfile desde un gesto del usuario con fade-in suave.
 * En navegadores sin control de volumen por software (Safari iOS), inicia directo sin fade falso.
 */
export const activarMusicaDesfile = (ambiente = 'lounge', fase = 'sale') => {
    const motor = asegurarMotor();
    const clave = motor.pistas[ambiente] !== undefined ? ambiente : 'lounge';
    motor.activo = true;
    motor.ambienteActual = clave;
    motor.faseActual = fase || 'sale';

    const pistaActiva = motor.pistas[clave];
    if (!motor.soportaVolumen) {
        cancelarAnimacion(motor);
        for (const [k, p] of Object.entries(motor.pistas)) {
            if (k !== clave && p) p.pause?.();
        }
        reproducirSeguro(pistaActiva);
        return;
    }

    reproducirSeguro(pistaActiva);

    const objetivos = construirObjetivos(motor.pistas, clave, obtenerVolumenFase(motor.faseActual));
    animarVolumenes(objetivos, DURACION_FADE_IN_MS, (m) => {
        for (const [k, p] of Object.entries(m.pistas)) {
            if (k !== m.ambienteActual && p) p.pause?.();
        }
    });
};

/**
 * Actualiza la mezcla en curso: hace crossfade si cambia el ambiente y modula el realce por fase.
 */
export const actualizarMusicaDesfile = (ambiente = 'lounge', fase = 'sale') => {
    const motor = asegurarMotor();
    if (!motor.activo) return;

    const clave = motor.pistas[ambiente] !== undefined ? ambiente : 'lounge';
    const faseNormalizada = fase || 'sale';
    const cambioAmbiente = clave !== motor.ambienteActual;
    const cambioFase = faseNormalizada !== motor.faseActual;

    if (!cambioAmbiente && !cambioFase) return;

    motor.ambienteActual = clave;
    motor.faseActual = faseNormalizada;

    if (!motor.soportaVolumen) {
        if (!cambioAmbiente) return;
        cancelarAnimacion(motor);
        for (const [k, p] of Object.entries(motor.pistas)) {
            if (k !== clave && p) p.pause?.();
        }
        reproducirSeguro(motor.pistas[clave]);
        return;
    }

    if (cambioAmbiente) {
        reproducirSeguro(motor.pistas[clave]);
    }

    const duracion = cambioAmbiente ? DURACION_CROSSFADE_MS : DURACION_MOD_FASE_MS;
    const objetivos = construirObjetivos(motor.pistas, clave, obtenerVolumenFase(faseNormalizada));

    animarVolumenes(objetivos, duracion, (m) => {
        if (!m.activo) return;
        for (const [k, p] of Object.entries(m.pistas)) {
            if (k !== m.ambienteActual && p) p.pause?.();
        }
    });
};

/**
 * Atenúa suavemente y pausa todas las pistas del desfile.
 */
export const desactivarMusicaDesfile = () => {
    if (!estado) return;
    const motor = estado;
    motor.activo = false;

    if (!motor.soportaVolumen) {
        cancelarAnimacion(motor);
        for (const p of Object.values(motor.pistas)) {
            p?.pause?.();
        }
        return;
    }

    const objetivos = construirObjetivos(motor.pistas, null, 0);
    animarVolumenes(objetivos, DURACION_FADE_OUT_MS, (m) => {
        if (m.activo) return;
        for (const p of Object.values(m.pistas)) {
            p?.pause?.();
        }
    });
};

/**
 * Restablece el estado interno del mezclador (útil para tests unitarios).
 */
export const reiniciarMotorMusica = () => {
    if (!estado) return;
    cancelarAnimacion(estado);
    for (const p of Object.values(estado.pistas)) {
        p?.pause?.();
    }
    estado = null;
};
