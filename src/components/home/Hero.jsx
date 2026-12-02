import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { ArrowRight, ChevronLeft, ChevronRight, VolumeX } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { resolveHeroImage, PORTADA_PROPIA } from '../../utils/helpers';
import { armarSlides, armarSlidesDesfileMovil, DESFILE, TAGLINE_LEGADO, elegirTaglinePortada, resolverEnlaceLook } from '../../utils/portadas';
import { activarMusicaDesfile, actualizarMusicaDesfile, desactivarMusicaDesfile } from '../../utils/musicaDesfile';
import { usePortadas, usePuedeVideo, CapaPortadas, PuntosPortada, PASO_MS } from './PortadaCarrusel';
import { Desfile } from './Desfile';

export const Hero = () => {
    const { siteConfig, inventory } = useStore();
    const sectionRef = useRef(null);
    const layerRef = useRef(null);
    const contentRef = useRef(null);
    const siguienteLookRef = useRef(null);
    const anteriorLookRef = useRef(null);
    const touchStartRef = useRef(null);
    const [sonidoActivo, setSonidoActivo] = useState(false);
    const [interactuoSwipe, setInteractuoSwipe] = useState(false);
    const [fraseAleatoria] = useState(() => elegirTaglinePortada());
    const [effectsReady, setEffectsReady] = useState(false);
    const [estadoDesfile, setEstadoDesfile] = useState(() => ({
        clave: 'sale-0',
        fase: 'sale',
        indice: 0,
        modelo: null,
        total: DESFILE.modelos.length,
        paso: 0,
    }));
    const alCambiarDesfile = useCallback((estado) => setEstadoDesfile(estado), []);

    const heroImage = resolveHeroImage(siteConfig);
    const esPortadaPropia = heroImage === PORTADA_PROPIA;
    const slidesCms = useMemo(() => armarSlides(siteConfig), [siteConfig]);
    const puedeVideo = usePuedeVideo();
    // En PC y móvil (salvo ahorro de datos / 2G / quietud), la portada corre el desfile real en video.
    const desfile = esPortadaPropia && puedeVideo && DESFILE.modelos.length > 0;
    // Respaldo liviano cuando no corre video: las 14 prendas reales en fotos .webp + puertas Art Déco.
    const desfileMovil = esPortadaPropia && !desfile && DESFILE.modelos.length > 0;
    const slides = useMemo(
        () => (desfileMovil ? armarSlidesDesfileMovil() : slidesCms),
        [desfileMovil, slidesCms]
    );
    const { activa, fase, vueltas, setActiva, rotando, visibles } = usePortadas(slides);

    const modeloActivo = desfile
        ? estadoDesfile?.modelo
        : (desfileMovil ? (DESFILE.modelos[activa] || DESFILE.modelos[0]) : null);

    const ambienteMusical = modeloActivo?.ambiente
        || (activa % 2 === 1 ? 'pasarela' : 'lounge');
    const faseMusical = desfile
        ? (estadoDesfile?.fase || 'sale')
        : (fase === 'abierta' ? 'pose' : 'entra');

    const puedeDeslizar = desfile ? DESFILE.modelos.length > 1 : slides.length > 1;

    const retrocederLook = useCallback(() => {
        if (!puedeDeslizar) return;
        setInteractuoSwipe(true);
        if (desfile) anteriorLookRef.current?.();
        else setActiva((i) => (i - 1 + slides.length) % slides.length);
    }, [puedeDeslizar, desfile, slides.length, setActiva]);

    const avanzarLook = useCallback(() => {
        if (!puedeDeslizar) return;
        setInteractuoSwipe(true);
        if (desfile) siguienteLookRef.current?.();
        else setActiva((i) => (i + 1) % slides.length);
    }, [puedeDeslizar, desfile, slides.length, setActiva]);

    const alTocarInicio = (e) => {
        if (!puedeDeslizar) return;
        const t = e.touches?.[0];
        if (!t) return;
        touchStartRef.current = { x: t.clientX, y: t.clientY, at: Date.now() };
    };

    const alTocarFin = (e) => {
        const inicio = touchStartRef.current;
        touchStartRef.current = null;
        if (!inicio || !puedeDeslizar) return;
        const t = e.changedTouches?.[0];
        if (!t) return;
        const dx = t.clientX - inicio.x;
        const dy = t.clientY - inicio.y;
        const dt = Date.now() - inicio.at;
        if (dt < 750 && Math.abs(dx) >= 42 && Math.abs(dx) > Math.abs(dy) * 1.2) {
            if (dx < 0) avanzarLook();
            else retrocederLook();
        }
    };

    useEffect(() => {
        if (!sonidoActivo) {
            desactivarMusicaDesfile();
            return undefined;
        }
        const silenciar = () => setSonidoActivo(false);
        const alVisibilidad = () => {
            if (document.hidden) silenciar();
        };
        const alScroll = () => {
            const rect = sectionRef.current?.getBoundingClientRect();
            if (rect ? rect.bottom <= 80 : window.scrollY > window.innerHeight * 0.85) {
                silenciar();
            }
        };
        document.addEventListener('visibilitychange', alVisibilidad);
        window.addEventListener('scroll', alScroll, { passive: true });
        return () => {
            document.removeEventListener('visibilitychange', alVisibilidad);
            window.removeEventListener('scroll', alScroll);
        };
    }, [sonidoActivo]);

    useEffect(() => {
        if (!sonidoActivo) return;
        actualizarMusicaDesfile(ambienteMusical, faseMusical);
    }, [sonidoActivo, ambienteMusical, faseMusical]);

    useEffect(() => () => desactivarMusicaDesfile(), []);

    const alternarSonido = () => {
        setSonidoActivo((activo) => {
            if (!activo) {
                activarMusicaDesfile(ambienteMusical, faseMusical);
                return true;
            }
            desactivarMusicaDesfile();
            return false;
        });
    };

    useEffect(() => {
        const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
        const schedule = window.requestIdleCallback || ((cb) => setTimeout(cb, 1500));
        const handle = schedule(() => setEffectsReady(true), { timeout: 2000 });

        if (reduced) return () => {};

        let raf = 0;
        let bound = false;
        const onScroll = () => {
            if (raf) return;
            raf = requestAnimationFrame(() => {
                const y = Math.min(window.scrollY, 600);
                if (layerRef.current) layerRef.current.style.transform = `translate3d(0, ${y * 0.22}px, 0) scale(1.08)`;
                if (contentRef.current) contentRef.current.style.transform = `translate3d(0, ${y * -0.06}px, 0)`;
                raf = 0;
            });
        };
        const bindTimeout = setTimeout(() => {
            window.addEventListener('scroll', onScroll, { passive: true });
            bound = true;
        }, 800);

        return () => {
            clearTimeout(bindTimeout);
            if (bound) window.removeEventListener('scroll', onScroll);
            if (raf) cancelAnimationFrame(raf);
            if (window.cancelIdleCallback && handle) window.cancelIdleCallback(handle);
        };
    }, []);

    const title = siteConfig?.hero?.title || 'LA BOUTIQUE';
    // Los textos viejos que quedaron guardados en el CMS se muestran con la
    // forma nueva; lo que el dueño edite después manda igual.
    const LEGADO = { 'DE LA ELEGANCIA': 'de la Elegancia', 'EXPLORAR SHOP': 'Ver la tienda' };
    const subtitle = LEGADO[siteConfig?.hero?.subtitle] || siteConfig?.hero?.subtitle || 'de la Elegancia';
    // El eslogan de la marca rota entre los editoriales de portada en cada visita,
    // salvo que el dueño cargue una frase propia nueva desde el CMS.
    const taglineGuardado = String(siteConfig?.hero?.tagline || siteConfig?.hero?.description || '').trim();
    const tagline = (taglineGuardado && taglineGuardado !== TAGLINE_LEGADO) ? taglineGuardado : fraseAleatoria;
    const [, lema, resto] = tagline.match(/^(.+?[.!?])\s+(\S.*)$/s) || [];

    const enlaceLook = useMemo(
        () => resolverEnlaceLook(inventory, modeloActivo),
        [inventory, modeloActivo]
    );
    const mostrarFichaLook = desfile
        ? Boolean(estadoDesfile?.modelo && estadoDesfile.fase !== 'entra')
        : Boolean(desfileMovil && modeloActivo);
    const indiceActivo = desfile ? (estadoDesfile?.indice ?? 0) : activa;
    const numeroLook = String(indiceActivo + 1).padStart(2, '0');
    const totalLooks = String(desfile ? (estadoDesfile?.total || DESFILE.modelos.length) : DESFILE.modelos.length).padStart(2, '0');
    const barraAnimandoMovil = desfileMovil && rotando && fase === 'abierta';
    const primera = slides[0];
    const MEDIA_TELEFONO = '(max-width: 1023px)';
    const MEDIA_ESCRITORIO = '(min-width: 1024px)';

    return (
        <section ref={sectionRef} className="relative lg:min-h-screen flex flex-col lg:flex-row lg:items-center justify-start overflow-hidden bg-cielo-dark">
            {primera && (
                <Helmet>
                    {esPortadaPropia ? (
                        <>
                            <link rel="preload" as="image" href={desfile ? DESFILE.escenaVacia : primera.telefono} media={MEDIA_TELEFONO} fetchPriority="high" />
                            <link rel="preload" as="image" href={desfile ? DESFILE.escenaVacia : primera.escritorio} media={MEDIA_ESCRITORIO} fetchPriority="high" />
                        </>
                    ) : (
                        <link rel="preload" as="image" href={primera.escritorio} fetchPriority="high" />
                    )}
                </Helmet>
            )}

            {/* En el teléfono el video/foto del desfile arranca debajo del menú fijo para no tapar
                la cabeza de ninguna modelo y dejar visible la ficha del look + botones en la primera
                pantalla. Soporta swipe horizontal tanto en video como en el respaldo de fotos. */}
            <div
                ref={layerRef}
                onTouchStart={alTocarInicio}
                onTouchEnd={alTocarFin}
                className={`relative ${
                    (desfile || desfileMovil) ? 'mt-[5.75rem] lg:mt-0 h-[56svh] sm:h-[62svh]' : 'h-[78svh]'
                } lg:h-auto lg:absolute lg:inset-x-0 lg:bottom-0 lg:top-[7.5rem] z-0 will-change-transform sin-textura ${
                    puedeDeslizar ? 'touch-pan-y select-none' : ''
                }`}
            >
                {desfile
                    ? <Desfile alCambiar={alCambiarDesfile} siguienteRef={siguienteLookRef} anteriorRef={anteriorLookRef} />
                    : <CapaPortadas visibles={visibles} activa={activa} fase={fase} vueltas={vueltas} propias={esPortadaPropia} />}
                <div className="lg:hidden absolute inset-x-0 bottom-0 h-24 bg-gradient-to-b from-transparent to-[#11100D] pointer-events-none" />
                {puedeDeslizar && !interactuoSwipe && (
                    <div
                        aria-hidden="true"
                        className="lg:hidden absolute bottom-3 right-4 z-10 inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#11100D]/65 border border-cielo-gold/30 backdrop-blur-md text-[9px] font-cinzel uppercase tracking-[0.25em] text-cielo-gold/90 pointer-events-none"
                    >
                        <ChevronLeft className="w-3 h-3" />
                        <span>Deslizá</span>
                        <ChevronRight className="w-3 h-3" />
                    </div>
                )}
            </div>

            {/* Los velos sólo tocan los bordes: arriba para el menú, abajo para el
                pase a la sección siguiente. Las modelos van a plena luz (pedido del
                dueño, 1/11/2026: «más premium»); antes un velo las apagaba enteras.
                La capa de fotos arranca debajo del menú (lg:top-[7.5rem]): en pantallas
                anchas y bajas el logo le tapaba la cabeza a la modelo del medio. */}
            <div
                className="hidden lg:block absolute inset-0 z-[1] pointer-events-none"
                style={{
                    background: `linear-gradient(180deg,
                        rgba(17,16,13,0.60) 0%,
                        rgba(17,16,13,0) 20%,
                        rgba(17,16,13,0) 90%,
                        rgba(17,16,13,0.80) 100%
                    )`
                }}
            />

            {/* Velo lateral: la columna de texto arranca sobre fondo oscuro sí o sí
                aunque la foto del CMS sea clara. Muere antes de la primera modelo. */}
            <div
                className="hidden lg:block absolute inset-0 z-[1] pointer-events-none"
                style={{
                    background: `linear-gradient(90deg,
                        rgba(17,16,13,0.70) 0%,
                        rgba(17,16,13,0.35) 24%,
                        rgba(17,16,13,0) 38%
                    )`
                }}
            />

            {!desfile && !desfileMovil && <PuntosPortada slides={slides} activa={activa} fase={fase} onElegir={setActiva} rotando={rotando} />}

            {effectsReady && (
                <div
                    className="absolute inset-0 z-[2] opacity-[0.04] mix-blend-overlay pointer-events-none"
                    style={{
                        backgroundImage: "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='160' height='160'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2' stitchTiles='stitch'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>\")",
                    }}
                />
            )}

            {/* La columna de texto vive en el aire oscuro de la izquierda de la portada
                (las modelos arrancan al 42% del ancho) y nunca pasa del 36% de la
                pantalla: antes el titular de 7vw se montaba sobre la primera modelo.
                lg:pt-28 deja libre el menú fijo en pantallas bajas. */}
            <div ref={contentRef} className="relative z-10 w-full lg:w-auto px-5 sm:px-6 lg:pl-[5.5vw] lg:pr-0 pt-2 lg:pt-28 pb-16 lg:pb-20 will-change-transform lg:max-w-[36vw]">

                {/* Ficha editorial del Look en móvil: permite pasar las 14 prendas e ir directo a la prenda activa */}
                {modeloActivo && (
                    <div className="lg:hidden flex flex-col gap-2 mb-5 px-4 py-3.5 bg-[#161410]/90 backdrop-blur-md border border-cielo-gold/35 shadow-[0_14px_34px_-12px_rgba(0,0,0,0.85)]">
                        <div className="flex items-center justify-between gap-3">
                            <span className="font-cinzel text-[10px] uppercase tracking-[0.32em] text-cielo-gold font-semibold tabular-nums">
                                LOOK {numeroLook} · {totalLooks}
                            </span>
                            <div className="flex items-center gap-1.5">
                                <button
                                    type="button"
                                    onClick={retrocederLook}
                                    aria-label="Ver look anterior del desfile"
                                    className="inline-flex items-center justify-center w-8 h-8 border border-cielo-gold/25 text-noche-100/85 active:scale-95 hover:text-cielo-gold hover:border-cielo-gold/55 transition-colors"
                                >
                                    <ChevronLeft className="w-4 h-4" />
                                </button>
                                <button
                                    type="button"
                                    onClick={avanzarLook}
                                    aria-label="Pasar al siguiente look del desfile"
                                    className="inline-flex items-center gap-1 h-8 px-2.5 border border-cielo-gold/25 font-cinzel text-[9px] uppercase tracking-[0.22em] text-noche-100/90 active:scale-95 hover:text-cielo-gold hover:border-cielo-gold/55 transition-colors"
                                >
                                    <span>Siguiente</span>
                                    <ChevronRight className="w-3.5 h-3.5" />
                                </button>
                            </div>
                        </div>

                        <div className="flex items-baseline justify-between gap-3">
                            <span className="font-serif text-xl tracking-wide text-white truncate">
                                {modeloActivo.nombre}
                            </span>
                            <Link
                                to={enlaceLook}
                                className="group shrink-0 inline-flex items-center gap-1.5 font-cinzel text-[10px] uppercase tracking-[0.24em] text-[#F3D985] border-b border-[#F3D985]/60 pb-0.5 transition-colors hover:text-white hover:border-white"
                            >
                                <span>Ver prenda</span>
                                <ArrowRight className="w-3.5 h-3.5 transition-transform duration-300 group-hover:translate-x-0.5" />
                            </Link>
                        </div>

                        <div className="w-full h-[2px] bg-cielo-gold/20 overflow-hidden mt-0.5" aria-hidden="true">
                            <div
                                key={desfile ? `barra-movil-v-${estadoDesfile.paso}` : `barra-movil-${activa}-${barraAnimandoMovil}`}
                                className={`h-full bg-gradient-to-r from-cielo-gold/70 via-cielo-gold to-[#F3D985] ${!desfile && barraAnimandoMovil ? 'portada-progreso' : ''}`}
                                style={desfile ? {
                                    animation: estadoDesfile.fase === 'pose' ? 'portada-progreso 8s linear forwards' : 'none',
                                    width: estadoDesfile.fase === 'pose' ? '0%' : '100%',
                                } : (barraAnimandoMovil
                                    ? { animationDuration: `${PASO_MS}ms` }
                                    : { width: rotando ? '0%' : '100%' })}
                            />
                        </div>
                    </div>
                )}

                <span className="portada-antetitulo hidden lg:block text-2xs uppercase tracking-[0.5em] font-medium text-cielo-gold/90 mb-7">
                    Colección 2027
                </span>

                {/* El titular es el lema: «La Boutique» ya lo dice el logo justo arriba.
                    Sin lema en el CMS vuelven el título y el subtítulo. */}
                {/* Cada palabra sube desde atrás de una ranura, una detrás de otra. */}
                <h1 aria-label={lema || title} className="font-serif leading-[1.04] text-noche-100 text-[clamp(2.1rem,9.6vw,2.9rem)] lg:text-[clamp(2.6rem,4.3vw,5.6rem)] text-balance">
                    {(lema || title).split(/\s+/).map((palabra, i, todas) => (
                        <React.Fragment key={i}>
                            <span aria-hidden="true" className="titular-palabra">
                                <span style={{ animationDelay: `${180 + i * 95}ms` }}>{palabra}</span>
                            </span>
                            {i < todas.length - 1 && ' '}
                        </React.Fragment>
                    ))}
                </h1>
                {!lema && <p className="font-serif italic font-light text-noche-100/90 mt-3 text-2xl">{subtitle}</p>}

                <span className="portada-regla hidden lg:block h-px w-14 bg-cielo-gold/50 mt-9" />

                <div className="mt-5 lg:mt-9 flex flex-col items-start animate-fadeIn opacity-0 [animation-delay:850ms]">
                    <p className="text-sm lg:text-[0.95rem] text-noche-300/90 max-w-sm font-light leading-relaxed">
                        {lema ? resto : tagline}
                    </p>
                </div>

                {/* Ficha editorial viva de la prenda en pantalla (escritorio) */}
                {modeloActivo && (
                    <div
                        className={`hidden lg:flex flex-col gap-2.5 mt-10 max-w-sm px-5 py-4 bg-[#11100D]/80 backdrop-blur-md border border-cielo-gold/35 shadow-[0_14px_34px_-12px_rgba(0,0,0,0.85)] transition-all duration-700 ease-out ${
                            mostrarFichaLook ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-2 pointer-events-none'
                        }`}
                    >
                        <div className="flex items-center justify-between gap-4">
                            <span className="font-cinzel text-[11px] uppercase tracking-[0.35em] text-cielo-gold font-semibold">
                                LOOK {numeroLook} · {totalLooks}
                            </span>
                            <button
                                type="button"
                                onClick={avanzarLook}
                                className="group inline-flex items-center gap-1 font-cinzel text-[10px] uppercase tracking-[0.26em] text-noche-100/85 hover:text-cielo-gold transition-colors"
                                aria-label="Pasar al siguiente look del desfile"
                            >
                                <span>Siguiente</span>
                                <ChevronRight className="w-3.5 h-3.5 transition-transform duration-300 group-hover:translate-x-0.5" />
                            </button>
                        </div>

                        <div className="flex items-baseline justify-between gap-4">
                            <span className="font-serif text-xl lg:text-2xl tracking-wide text-white">
                                {modeloActivo.nombre}
                            </span>
                            <Link
                                to={enlaceLook}
                                className="group shrink-0 inline-flex items-center gap-1.5 font-cinzel text-[11px] uppercase tracking-[0.24em] text-[#F3D985] border-b border-[#F3D985]/60 pb-0.5 transition-colors hover:text-white hover:border-white"
                            >
                                <span>Ver prenda</span>
                                <ArrowRight className="w-3.5 h-3.5 transition-transform duration-300 group-hover:translate-x-0.5" />
                            </Link>
                        </div>

                        <div className="w-full h-[2px] bg-cielo-gold/20 overflow-hidden mt-0.5" aria-hidden="true">
                            <div
                                key={desfile ? `barra-${estadoDesfile.paso}` : `barra-lg-${activa}-${barraAnimandoMovil}`}
                                className={`h-full bg-gradient-to-r from-cielo-gold/70 via-cielo-gold to-[#F3D985] ${!desfile && barraAnimandoMovil ? 'portada-progreso' : ''}`}
                                style={desfile ? {
                                    animation: estadoDesfile.fase === 'pose' ? 'portada-progreso 8s linear forwards' : 'none',
                                    width: estadoDesfile.fase === 'pose' ? '0%' : '100%',
                                } : (barraAnimandoMovil ? { animationDuration: `${PASO_MS}ms` } : { width: rotando ? '0%' : '100%' })}
                            />
                        </div>
                    </div>
                )}

                {/* Acciones de portada: en móvil suma acceso directo al catálogo junto al botón de música; en escritorio conserva la pastilla discreta debajo de la ficha */}
                <div className="mt-6 lg:mt-5 flex flex-wrap items-center gap-3">
                    <Link
                        to="/shop"
                        className="lg:hidden group inline-flex items-center justify-center gap-2 min-h-[42px] px-5 py-2.5 border border-cielo-gold/60 bg-cielo-gold/10 backdrop-blur-md font-cinzel text-[11px] uppercase tracking-[0.26em] text-[#F3D985] active:scale-[0.98] transition-all duration-300 hover:bg-cielo-gold/20 hover:text-white"
                    >
                        <span>Explorar tienda</span>
                        <ArrowRight className="w-3.5 h-3.5 transition-transform duration-300 group-hover:translate-x-0.5" />
                    </Link>

                    <button
                        type="button"
                        onClick={alternarSonido}
                        aria-pressed={sonidoActivo}
                        aria-label={sonidoActivo ? 'Silenciar música de la boutique' : 'Activar música ambiente de la boutique'}
                        className={`inline-flex items-center justify-center gap-2.5 min-h-[42px] lg:min-h-0 px-4 lg:px-3.5 py-2.5 lg:py-2 border backdrop-blur-md font-cinzel text-[10px] uppercase tracking-[0.26em] active:scale-[0.98] transition-all duration-300 ${
                            sonidoActivo
                                ? 'border-cielo-gold/65 bg-[#11100D]/85 text-[#F3D985] shadow-[0_8px_24px_-10px_rgba(212,175,55,0.45)]'
                                : 'border-cielo-gold/30 bg-[#11100D]/65 text-noche-200/85 hover:text-cielo-gold hover:border-cielo-gold/55'
                        }`}
                    >
                        {sonidoActivo ? (
                            <span className="inline-flex items-end gap-[2px] h-3 w-3.5 justify-center" aria-hidden="true">
                                <span className="musica-barra w-[2px] h-full bg-cielo-gold rounded-full" style={{ animationDelay: '0ms' }} />
                                <span className="musica-barra w-[2px] h-full bg-[#F3D985] rounded-full" style={{ animationDelay: '180ms' }} />
                                <span className="musica-barra w-[2px] h-full bg-cielo-gold rounded-full" style={{ animationDelay: '340ms' }} />
                            </span>
                        ) : (
                            <VolumeX className="w-3.5 h-3.5 text-cielo-gold/75" />
                        )}
                        <span className="lg:hidden">{sonidoActivo ? 'Música activa' : 'Música'}</span>
                        <span className="hidden lg:inline">{sonidoActivo ? 'Música activa' : 'Música del desfile'}</span>
                    </button>
                </div>

            </div>

            <div className="absolute bottom-10 right-8 z-10 hidden lg:flex flex-col items-center gap-3 opacity-40">
                <span className="text-[9px] uppercase tracking-[0.4em] text-noche-300/85 [writing-mode:vertical-rl]">Scroll</span>
                <div className="w-px h-12 bg-gradient-to-b from-cielo-gold/60 to-transparent" />
            </div>
        </section>
    );
};
