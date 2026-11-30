// Las portadas del hero.
//
// Cada portada viene en dos archivos y no en uno solo con `srcSet`: la foto de
// modelo es vertical (2:3) y el hero es apaisado, asi que la de escritorio se
// arma extendiendo el dorado a los costados y la del telefono lleva la foto
// casi entera. Con un srcSet por ancho el telefono elegia la apaisada
// (390 px x DPR 3 = 1170 > 760) y se comia a la modelo. Se generan con
// `scripts/armar-portada.py`.

import { PORTADA_PROPIA, resolveHeroImage } from './helpers';

// Desde el 23/11/2026: la brasilera de Flow sobre paneles art déco. Escritorio
// 16:9 con la modelo en el tercio derecho (la izquierda en penumbra, ahí va el
// texto); teléfono 9:16 con la cabeza al ~21 % para que el menú no la tape.
// Al cambiar una portada, cambiar el NOMBRE del archivo: el service worker y la
// CDN siguen sirviendo la vieja si el nombre es el mismo.
export const PORTADAS_PROPIAS = [
    { escritorio: '/portada-deco-1.webp', telefono: '/portada-deco-1-sm.webp', respaldo: '/portada-deco-1.jpg' },
    { escritorio: '/portada-deco-2.webp', telefono: '/portada-deco-2-sm.webp', respaldo: '/portada-deco-2.jpg' },
    { escritorio: '/portada-deco-3.webp', telefono: '/portada-deco-3-sm.webp', respaldo: '/portada-deco-3.jpg' },
];

// Pistas de música continua del desfile (public/desfile/musica/), normalizadas a -16 LUFS.
export const MUSICA_DESFILE = {
    pasarela: '/desfile/musica/pasarela.mp3',
    lounge: '/desfile/musica/lounge.mp3',
};

// El desfile de escritorio (Desfile.jsx): cada modelo con su pose (foto y, si hay,
// video en el lugar), el video en que entra por la puerta y en el que sale.
// Los cuadros de los extremos coinciden: escena vacía o la pose.
export const DESFILE = {
    escenaVacia: '/desfile/escena-vacia.webp',
    modelos: [
        {
            nombre: 'Gamulán Crema',
            buscar: ['gamulan', 'crema', 'nude'],
            calzado: 'botas',
            ambiente: 'lounge',
            foto: '/desfile/gamulan-crema-pose-v4.webp',
            pose: '/desfile/gamulan-crema-pose-v4.mp4',
            entra: '/desfile/gamulan-crema-entra-v4.mp4',
            sale: '/desfile/gamulan-crema-sale-v4.mp4',
        },
        {
            nombre: 'Campera Chocolate',
            buscar: ['campera', 'chocolate'],
            calzado: 'botas',
            ambiente: 'lounge',
            foto: '/desfile/chocolate-pose-v4.webp',
            pose: '/desfile/chocolate-pose-v4.mp4',
            entra: '/desfile/chocolate-entra-v4.mp4',
            sale: '/desfile/chocolate-sale-v4.mp4',
        },
        {
            nombre: 'Sweater Negro',
            buscar: ['sweater', 'negro'],
            calzado: 'botas',
            ambiente: 'lounge',
            foto: '/desfile/sweater-negro-pose-v4.webp',
            pose: '/desfile/sweater-negro-pose-v4.mp4',
            entra: '/desfile/sweater-negro-entra-v4.mp4',
            sale: '/desfile/sweater-negro-sale-v4.mp4',
        },
        {
            nombre: 'Campera Negra',
            buscar: ['campera', 'negra'],
            calzado: 'botas',
            ambiente: 'pasarela',
            foto: '/desfile/campera-negra-pose-v4.webp',
            pose: '/desfile/campera-negra-pose-v4.mp4',
            entra: '/desfile/campera-negra-entra-v4.mp4',
            sale: '/desfile/campera-negra-sale-v4.mp4',
        },
        {
            nombre: 'Gamulán Chocolate',
            buscar: ['gamulan', 'chocolate'],
            calzado: 'botas',
            ambiente: 'lounge',
            foto: '/desfile/gamulan-chocolate-pose-v4.webp',
            pose: '/desfile/gamulan-chocolate-pose-v4.mp4',
            entra: '/desfile/gamulan-chocolate-entra-v4.mp4',
            sale: '/desfile/gamulan-chocolate-sale-v4.mp4',
        },
        {
            nombre: 'Body Blanco',
            buscar: ['body', 'blanco'],
            calzado: 'tacos',
            ambiente: 'pasarela',
            foto: '/desfile/body-blanco-pose-v3.webp',
            pose: '/desfile/body-blanco-pose-v3.mp4',
            entra: '/desfile/body-blanco-entra-v4.mp4',
            sale: '/desfile/body-blanco-sale-v4.mp4',
        },
        {
            nombre: 'Jean Chupín',
            buscar: ['jean', 'chupin'],
            calzado: 'zapatillas',
            ambiente: 'pasarela',
            foto: '/desfile/jean-chupin-pose-v4.webp',
            pose: '/desfile/jean-chupin-pose-v4.mp4',
            entra: '/desfile/jean-chupin-entra-v4.mp4',
            sale: '/desfile/jean-chupin-sale-v4.mp4',
        },
        {
            nombre: 'Jean Oxford',
            buscar: ['jean', 'oxford'],
            calzado: 'tacos',
            ambiente: 'pasarela',
            foto: '/desfile/jean-oxford-pose-v4.webp',
            pose: '/desfile/jean-oxford-pose-v4.mp4',
            entra: '/desfile/jean-oxford-entra-v4.mp4',
            sale: '/desfile/jean-oxford-sale-v4.mp4',
        },
        {
            nombre: 'Musculosa Chocolate',
            buscar: ['musculosa', 'choco'],
            calzado: 'tacos',
            ambiente: 'lounge',
            foto: '/desfile/musculosa-choco-pose-v4.webp',
            pose: '/desfile/musculosa-choco-pose-v4.mp4',
            entra: '/desfile/musculosa-choco-entra-v4.mp4',
            sale: '/desfile/musculosa-choco-sale-v4.mp4',
        },
        {
            nombre: 'Remera Chocolate',
            buscar: ['remera', 'choco'],
            calzado: 'sandalias',
            ambiente: 'lounge',
            foto: '/desfile/remera-choco-pose-v4.webp',
            pose: '/desfile/remera-choco-pose-v4.mp4',
            entra: '/desfile/remera-choco-entra-v4.mp4',
            sale: '/desfile/remera-choco-sale-v4.mp4',
        },
        {
            nombre: 'Short Negro',
            buscar: ['short', 'negro'],
            calzado: 'tacos',
            ambiente: 'pasarela',
            foto: '/desfile/short-negro-pose-v4.webp',
            pose: '/desfile/short-negro-pose-v4.mp4',
            entra: '/desfile/short-negro-entra-v4.mp4',
            sale: '/desfile/short-negro-sale-v4.mp4',
        },
        {
            nombre: 'Short Rústico',
            buscar: ['short', 'rustico'],
            calzado: 'zapatillas',
            ambiente: 'pasarela',
            foto: '/desfile/short-rustico-pose-v4.webp',
            pose: '/desfile/short-rustico-pose-v4.mp4',
            entra: '/desfile/short-rustico-entra-v4.mp4',
            sale: '/desfile/short-rustico-sale-v4.mp4',
        },
        {
            nombre: 'Sweater Gris',
            buscar: ['sweater', 'gris'],
            calzado: 'botas',
            ambiente: 'lounge',
            foto: '/desfile/sweater-gris-pose-v4.webp',
            pose: '/desfile/sweater-gris-pose-v4.mp4',
            entra: '/desfile/sweater-gris-entra-v4.mp4',
            sale: '/desfile/sweater-gris-sale-v4.mp4',
        },
        {
            nombre: 'Top Camel',
            buscar: ['top', 'camel'],
            calzado: 'tacos',
            ambiente: 'pasarela',
            foto: '/desfile/top-camel-pose-v4.webp',
            pose: '/desfile/top-camel-pose-v4.mp4',
            entra: '/desfile/top-camel-entra-v4.mp4',
            sale: '/desfile/top-camel-sale-v4.mp4',
        },
    ],
};

const normalizar = (slide) => {
    if (typeof slide === 'string') {
        const url = slide.trim();
        return url ? { escritorio: url, telefono: url, respaldo: url } : null;
    }
    if (!slide || typeof slide !== 'object') return null;
    const escritorio = String(slide.escritorio || slide.image || slide.url || '').trim();
    if (!escritorio) return null;
    return {
        escritorio,
        telefono: String(slide.telefono || escritorio).trim(),
        respaldo: String(slide.respaldo || escritorio).trim(),
    };
};

// Devuelve SIEMPRE al menos una portada: el hero sin imagen no existe.
export const armarSlides = (siteConfig) => {
    const delCms = siteConfig?.hero?.slides;
    if (Array.isArray(delCms)) {
        const limpias = delCms.map(normalizar).filter(Boolean);
        if (limpias.length) return limpias;
    }
    // Compatibilidad: si alguien dejo una sola imagen cargada a mano, manda esa.
    const unica = resolveHeroImage(siteConfig);
    if (unica && unica !== PORTADA_PROPIA) return [normalizar(unica)];
    return PORTADAS_PROPIAS;
};

// El carrusel sólo tiene sentido con más de una foto.
export const rota = (slides) => Array.isArray(slides) && slides.length > 1;

// Frases editoriales de portada: titular corto + bajada. Se rota al azar en
// cada visita/recarga (sin repetir la inmediata anterior) salvo que el CMS
// tenga cargada una frase personalizada nueva.
export const TAGLINE_LEGADO = 'Elegancia que habla por vos. Prendas elegidas una a una para la mujer que se viste con intención.';

export const TAGLINES_PORTADA = [
    'Lujo en cada detalle. Edición seleccionada de piezas femeninas pensadas para elevar tu presencia de la mañana a la noche.',
    'El arte de dejar huella. Siluetas atemporales, curadas con criterio de atelier para mujeres que eligen distinguirse sin esfuerzo.',
    'Sofisticación sin reglas. Diseño femenino de líneas impecables y caída perfecta, elegido pieza por pieza.',
    'Tu firma personal. Moda femenina de autor y siluetas que trascienden temporadas.',
    'Presencia que se siente. Prendas de corte impecable para mujeres que convierten lo cotidiano en pasarela.',
    'Belleza en movimiento. Texturas nobles y caída perfecta seleccionadas para acompañar cada paso.',
    'Distinción natural. Piezas exclusivas pensadas para realzar tu estilo propio en cada ocasión.',
    'Elegancia atemporal. Una curaduría íntima de moda femenina donde cada prenda cuenta una historia.',
    'Actitud de atelier. Cortes definidos y detalles en oro para vestir con carácter y sutileza.',
    'Tu momento, tu estilo. Ediciones limitadas creadas para brillar con luz propia del día a la noche.',
];

const CLAVE_TAGLINE_SESION = 'lbde_tagline_idx';

export const elegirTaglinePortada = (siteConfig, azar = Math.random) => {
    const guardado = String(siteConfig?.hero?.tagline || siteConfig?.hero?.description || '').trim();
    if (guardado && guardado !== TAGLINE_LEGADO) return guardado;

    const total = TAGLINES_PORTADA.length;
    let previo = -1;
    try {
        const crudo = window.sessionStorage?.getItem(CLAVE_TAGLINE_SESION);
        if (crudo !== null && crudo !== '') previo = Number(crudo);
    } catch {
        // Sin acceso a sessionStorage (modo privado o tests)
    }

    let indice = Math.floor(azar() * total) % total;
    if (total > 1 && indice === previo) {
        indice = (indice + 1) % total;
    }

    try {
        window.sessionStorage?.setItem(CLAVE_TAGLINE_SESION, String(indice));
    } catch {
        // Sin acceso a sessionStorage
    }
    return TAGLINES_PORTADA[indice];
};
