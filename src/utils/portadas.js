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
            foto: '/portada-deco-1.webp',
            pose: '/desfile/gamulan-pose-v2.mp4',
            entra: '/desfile/gamulan-entra-v2.mp4',
            sale: '/desfile/gamulan-sale-v2.mp4',
        },
        {
            nombre: 'Campera Chocolate',
            buscar: ['campera', 'chocolate'],
            calzado: 'botas',
            foto: '/desfile/chocolate-pose.webp',
            pose: '/desfile/chocolate-pose-v2.mp4',
            entra: '/desfile/chocolate-entra-v2.mp4',
            sale: '/desfile/chocolate-sale-v2.mp4',
        },
        {
            nombre: 'Sweater Negro',
            buscar: ['sweater', 'negro'],
            calzado: 'botas',
            foto: '/desfile/sweater-negro-pose.webp',
            pose: '/desfile/sweater-negro-pose.mp4',
            entra: '/desfile/sweater-negro-entra.mp4',
            sale: '/desfile/sweater-negro-sale.mp4',
        },
        {
            nombre: 'Campera Negra',
            buscar: ['campera', 'negra'],
            calzado: 'botas',
            foto: '/desfile/campera-negra-pose.webp',
            pose: '/desfile/campera-negra-pose.mp4',
            entra: '/desfile/campera-negra-entra.mp4',
            sale: '/desfile/campera-negra-sale.mp4',
        },
        {
            nombre: 'Gamulán Chocolate',
            buscar: ['gamulan', 'chocolate'],
            calzado: 'botas',
            foto: '/desfile/gamulan-chocolate-pose.webp',
            pose: '/desfile/gamulan-chocolate-pose.mp4',
            entra: '/desfile/gamulan-chocolate-entra.mp4',
            sale: '/desfile/gamulan-chocolate-sale.mp4',
        },
        {
            nombre: 'Body Blanco',
            buscar: ['body', 'blanco'],
            calzado: 'tacos',
            foto: '/desfile/body-blanco-pose.webp',
            pose: '/desfile/body-blanco-pose.mp4',
            entra: '/desfile/body-blanco-entra.mp4',
            sale: '/desfile/body-blanco-sale.mp4',
        },
        {
            nombre: 'Jean Chupín',
            buscar: ['jean', 'chupin'],
            calzado: 'zapatillas',
            foto: '/desfile/jean-chupin-pose.webp',
            pose: '/desfile/jean-chupin-pose.mp4',
            entra: '/desfile/jean-chupin-entra.mp4',
            sale: '/desfile/jean-chupin-sale.mp4',
        },
        {
            nombre: 'Jean Oxford',
            buscar: ['jean', 'oxford'],
            calzado: 'tacos',
            foto: '/desfile/jean-oxford-pose.webp',
            pose: '/desfile/jean-oxford-pose.mp4',
            entra: '/desfile/jean-oxford-entra.mp4',
            sale: '/desfile/jean-oxford-sale.mp4',
        },
        {
            nombre: 'Musculosa Chocolate',
            buscar: ['musculosa', 'choco'],
            calzado: 'tacos',
            foto: '/desfile/musculosa-choco-pose.webp',
            pose: '/desfile/musculosa-choco-pose.mp4',
            entra: '/desfile/musculosa-choco-entra.mp4',
            sale: '/desfile/musculosa-choco-sale.mp4',
        },
        {
            nombre: 'Remera Chocolate',
            buscar: ['remera', 'choco'],
            calzado: 'sandalias',
            foto: '/desfile/remera-choco-pose.webp',
            pose: '/desfile/remera-choco-pose.mp4',
            entra: '/desfile/remera-choco-entra.mp4',
            sale: '/desfile/remera-choco-sale.mp4',
        },
        {
            nombre: 'Short Negro',
            buscar: ['short', 'negro'],
            calzado: 'tacos',
            foto: '/desfile/short-negro-pose.webp',
            pose: '/desfile/short-negro-pose.mp4',
            entra: '/desfile/short-negro-entra.mp4',
            sale: '/desfile/short-negro-sale.mp4',
        },
        {
            nombre: 'Short Rústico',
            buscar: ['short', 'rustico'],
            calzado: 'zapatillas',
            foto: '/desfile/short-rustico-pose.webp',
            pose: '/desfile/short-rustico-pose.mp4',
            entra: '/desfile/short-rustico-entra.mp4',
            sale: '/desfile/short-rustico-sale.mp4',
        },
        {
            nombre: 'Sweater Gris',
            buscar: ['sweater', 'gris'],
            calzado: 'botas',
            foto: '/desfile/sweater-gris-pose.webp',
            pose: '/desfile/sweater-gris-pose.mp4',
            entra: '/desfile/sweater-gris-entra.mp4',
            sale: '/desfile/sweater-gris-sale.mp4',
        },
        {
            nombre: 'Top Camel',
            buscar: ['top', 'camel'],
            calzado: 'tacos',
            foto: '/desfile/top-camel-pose.webp',
            pose: '/desfile/top-camel-pose.mp4',
            entra: '/desfile/top-camel-entra.mp4',
            sale: '/desfile/top-camel-sale.mp4',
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
