import React, { useEffect, useMemo, useRef, useState } from 'react';
import { DESFILE } from '../../utils/portadas';

// El desfile de la portada en escritorio (pedido del dueño, 24/11/2026): la
// puerta art déco del fondo se abre, la modelo sale caminando hasta su lugar,
// la puerta se cierra; posa; la puerta se vuelve a abrir, ella entra y sale la
// siguiente con otra prenda. Cada tramo es un video de Flow cuyo primer y
// último cuadro coinciden con el del tramo vecino (la escena vacía o la pose).
//
// Cuidados:
//  1. La imagen base (LCP) es la puerta cerrada vacía; en cada carga de la
//     tienda se baraja el orden para que salga una modelo distinta al azar.
//  2. Se mantienen montados el tramo anterior (congelado en su último cuadro),
//     el actual y el siguiente precargado: la misma key evita recrear el <video>
//     y el actual hace un fundido rápido recién cuando empieza a reproducir.

const PAUSA_FOTO_MS = 8000;

const barajar = (lista) => {
    const copia = [...lista];
    for (let i = copia.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [copia[i], copia[j]] = [copia[j], copia[i]];
    }
    return copia;
};

const armarTramos = (modelos) => modelos.flatMap((m, i) => [
    { clave: `sale-${i}`, fase: 'sale', indice: i, modelo: m, video: m.sale, poster: DESFILE.escenaVacia },
    { clave: `pose-${i}`, fase: 'pose', indice: i, modelo: m, video: m.pose, foto: m.foto, poster: m.foto },
    { clave: `entra-${i}`, fase: 'entra', indice: i, modelo: m, video: m.entra, poster: m.foto },
]);

const CLASE = 'absolute inset-0 h-full object-cover object-center portada-propia lg:left-auto lg:w-auto lg:max-w-none';

const Tramo = ({ tramo, rol, conAudio, alTerminar }) => {
    const ref = useRef(null);
    const [listo, setListo] = useState(!tramo.video);

    useEffect(() => {
        const v = ref.current;
        if (!v) return;
        v.muted = !conAudio || rol !== 'actual';
        v.volume = 0.65;
    }, [conAudio, rol]);

    useEffect(() => {
        const v = ref.current;
        if (rol !== 'actual') {
            if (rol === 'siguiente' && v) v.pause?.();
            return undefined;
        }
        if (tramo.video && v) {
            setListo(false);
            v.currentTime = 0;
            v.play?.().catch(() => alTerminar());
            const respaldo = setTimeout(() => setListo(true), 180);
            return () => clearTimeout(respaldo);
        }
        setListo(true);
        const id = setTimeout(alTerminar, PAUSA_FOTO_MS);
        return () => clearTimeout(id);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [rol]);

    const zIndex = rol === 'actual' ? 3 : rol === 'anterior' ? 2 : 1;
    const opacity = rol === 'anterior' ? 1 : rol === 'actual' ? (listo ? 1 : 0) : 0;
    const estilo = { aspectRatio: '16 / 9', zIndex, opacity };

    if (!tramo.video) {
        return <img src={tramo.foto} alt="" aria-hidden="true" className={CLASE} style={estilo} />;
    }
    return (
        <video
            ref={ref}
            src={tramo.video}
            poster={tramo.poster || tramo.foto}
            muted={!conAudio || rol !== 'actual'}
            playsInline
            preload="auto"
            aria-hidden="true"
            onPlaying={() => rol === 'actual' && setListo(true)}
            onEnded={() => rol === 'actual' && alTerminar()}
            className={`${CLASE} transition-opacity duration-200`}
            style={estilo}
        />
    );
};

export const Desfile = ({ alCambiar, siguienteRef, conAudio = false }) => {
    const modelosOrdenados = useMemo(() => barajar(DESFILE.modelos), []);
    const tramos = useMemo(() => armarTramos(modelosOrdenados), [modelosOrdenados]);
    const [paso, setPaso] = useState(0);
    const totalTramos = tramos.length;
    const actual = tramos[paso % totalTramos];

    useEffect(() => {
        alCambiar?.({
            clave: actual.clave,
            fase: actual.fase,
            indice: actual.indice,
            modelo: actual.modelo,
            total: modelosOrdenados.length,
            paso,
        });
    }, [actual.clave, actual.fase, actual.indice, actual.modelo, alCambiar, modelosOrdenados.length, paso]);

    const avanzar = () => setPaso((p) => p + 1);

    // Permite pasar directo a la apertura de puerta del siguiente look.
    useEffect(() => {
        if (!siguienteRef) return undefined;
        siguienteRef.current = () => {
            setPaso((p) => (Math.floor(p / 3) + 1) * 3);
        };
        return () => { siguienteRef.current = null; };
    }, [siguienteRef]);

    const ventana = [
        ...(paso > 0 ? [{ idx: paso - 1, rol: 'anterior' }] : []),
        { idx: paso, rol: 'actual' },
        { idx: paso + 1, rol: 'siguiente' },
    ];

    return (
        <>
            {/* La escena vacía con la puerta cerrada es el LCP base: el primer look
                entra siempre saliendo desde adentro, sin nadie parado de entrada. */}
            <img
                src={DESFILE.escenaVacia}
                alt=""
                aria-hidden="true"
                fetchPriority="high"
                className={CLASE}
                style={{ aspectRatio: '16 / 9', zIndex: 1 }}
            />
            {ventana.map(({ idx, rol }) => {
                const tramo = tramos[idx % totalTramos];
                return (
                    <Tramo
                        key={`${idx}-${tramo.clave}`}
                        tramo={tramo}
                        rol={rol}
                        conAudio={conAudio}
                        alTerminar={avanzar}
                    />
                );
            })}
            {actual.fase === 'pose' && (
                <span key={`luz-${paso}`} aria-hidden="true" className="portada-luz tras-puertas" style={{ zIndex: 4 }} />
            )}
        </>
    );
};

export default Desfile;
