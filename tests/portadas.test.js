import { describe, it, expect } from 'vitest';
import { armarSlides, armarSlidesDesfileMovil, rota, PORTADAS_PROPIAS, DESFILE, MUSICA_DESFILE, TAGLINES_PORTADA, TAGLINE_LEGADO, elegirTaglinePortada, resolverEnlaceLook } from '../src/utils/portadas';

describe('armarSlides', () => {
    it('sin configuración devuelve las portadas propias', () => {
        expect(armarSlides(undefined)).toEqual(PORTADAS_PROPIAS);
        expect(armarSlides({})).toEqual(PORTADAS_PROPIAS);
    });

    it('una foto de Unsplash no cuenta como portada configurada', () => {
        const cfg = { hero: { image: 'https://images.unsplash.com/photo-123' } };
        expect(armarSlides(cfg)).toEqual(PORTADAS_PROPIAS);
    });

    it('respeta una sola imagen cargada a mano en el CMS', () => {
        const cfg = { hero: { image: 'https://res.cloudinary.com/x/hero.jpg' } };
        const s = armarSlides(cfg);
        expect(s).toHaveLength(1);
        expect(s[0].escritorio).toBe('https://res.cloudinary.com/x/hero.jpg');
        expect(s[0].telefono).toBe('https://res.cloudinary.com/x/hero.jpg');
    });

    it('toma la lista del CMS, sea de textos o de objetos', () => {
        const cfg = {
            hero: {
                image: 'https://res.cloudinary.com/x/vieja.jpg',
                slides: [
                    'https://res.cloudinary.com/x/a.jpg',
                    { escritorio: '/b.webp', telefono: '/b-sm.webp' },
                ],
            },
        };
        const s = armarSlides(cfg);
        expect(s).toHaveLength(2);
        expect(s[0]).toEqual({
            escritorio: 'https://res.cloudinary.com/x/a.jpg',
            telefono: 'https://res.cloudinary.com/x/a.jpg',
            respaldo: 'https://res.cloudinary.com/x/a.jpg',
        });
        expect(s[1].telefono).toBe('/b-sm.webp');
        expect(s[1].respaldo).toBe('/b.webp');
    });

    it('descarta entradas vacías y no se queda sin portada', () => {
        expect(armarSlides({ hero: { slides: ['', '   ', null, {}] } })).toEqual(PORTADAS_PROPIAS);
    });

    it('rota sólo con más de una', () => {
        expect(rota([PORTADAS_PROPIAS[0], PORTADAS_PROPIAS[0]])).toBe(true);
        expect(rota([PORTADAS_PROPIAS[0]])).toBe(false);
        expect(rota(undefined)).toBe(false);
    });
});

describe('DESFILE', () => {
    it('incluye escena vacía y las 14 prendas con sus cuatro recursos, calzado y ambiente musical', () => {
        expect(DESFILE.escenaVacia).toBe('/desfile/escena-vacia.webp');
        expect(DESFILE.modelos).toHaveLength(14);
        expect(Object.keys(MUSICA_DESFILE)).toEqual(['pasarela', 'lounge']);
        for (const m of DESFILE.modelos) {
            expect(m.nombre).toBeTruthy();
            expect(['tacos', 'botas', 'zapatillas', 'sandalias']).toContain(m.calzado);
            expect(['pasarela', 'lounge']).toContain(m.ambiente);
            expect(m.foto).toMatch(/^\/(desfile\/|portada-)/);
            expect(m.pose).toMatch(/^\/desfile\/.+\.mp4$/);
            expect(m.entra).toMatch(/^\/desfile\/.+\.mp4$/);
            expect(m.sale).toMatch(/^\/desfile\/.+\.mp4$/);
        }
    });
});

describe('TAGLINES_PORTADA', () => {
    it('tiene 10 frases editoriales válidas con titular y bajada', () => {
        expect(TAGLINES_PORTADA).toHaveLength(10);
        for (const t of TAGLINES_PORTADA) {
            const partes = t.match(/^(.+?[.!?])\s+(\S.*)$/s);
            expect(partes).not.toBeNull();
        }
    });

    it('rota frases aleatorias, ignora el texto legado y respeta textos propios del CMS', () => {
        const elegida0 = elegirTaglinePortada({}, () => 0);
        const elegidaUlt = elegirTaglinePortada({ hero: { tagline: TAGLINE_LEGADO } }, () => 0.99);
        expect(elegida0).toBe(TAGLINES_PORTADA[0]);
        expect(elegidaUlt).toBe(TAGLINES_PORTADA[TAGLINES_PORTADA.length - 1]);
        expect(elegirTaglinePortada({ hero: { tagline: 'Frase propia. Con estilo.' } })).toBe('Frase propia. Con estilo.');
    });
});

describe('resolverEnlaceLook', () => {
    it('cada una de las 14 prendas del desfile tiene un productId único', () => {
        const ids = DESFILE.modelos.map((m) => m.productId);
        expect(ids.every((id) => typeof id === 'string' && id.trim().length > 0)).toBe(true);
        expect(new Set(ids).size).toBe(DESFILE.modelos.length);
    });

    it('resuelve el id exacto aunque haya prendas con el mismo título', () => {
        const inventario = [
            { id: '8XmGaclAYNvomUl5z3a7', name: 'GAMULAN FORRADO CON CORDERITO', description: 'tono chocolate' },
            { id: 'ZJlNjS4UhPLyke457TCz', name: 'GAMULAN FORRADO CON CORDERITO', description: 'tono crema' },
            { id: 'ZbZ90zIq0gOgm51ivZuR', name: 'SWEATER LANILLA', description: 'negro escote V' },
            { id: 'uflB3yHic5L6tYN3xU2M', name: 'SWEATER LANILLA', description: 'gris escote V' },
        ];
        const crema = DESFILE.modelos.find((m) => m.nombre === 'Gamulán Crema');
        const choco = DESFILE.modelos.find((m) => m.nombre === 'Gamulán Chocolate');
        const negro = DESFILE.modelos.find((m) => m.nombre === 'Sweater Negro');
        const gris = DESFILE.modelos.find((m) => m.nombre === 'Sweater Gris');

        expect(resolverEnlaceLook(inventario, crema)).toBe('/product/ZJlNjS4UhPLyke457TCz');
        expect(resolverEnlaceLook(inventario, choco)).toBe('/product/8XmGaclAYNvomUl5z3a7');
        expect(resolverEnlaceLook(inventario, negro)).toBe('/product/ZbZ90zIq0gOgm51ivZuR');
        expect(resolverEnlaceLook(inventario, gris)).toBe('/product/uflB3yHic5L6tYN3xU2M');
    });

    it('apunta a /product/:id aun antes de que termine de cargar el inventario', () => {
        const body = DESFILE.modelos.find((m) => m.nombre === 'Body Blanco');
        expect(resolverEnlaceLook([], body)).toBe('/product/uY7rvGoIazpMDpaHKm4q');
        expect(resolverEnlaceLook(undefined, body)).toBe('/product/uY7rvGoIazpMDpaHKm4q');
    });

    it('hace fallback por nombre/descripción y vuelve a /shop si no hay coincidencia', () => {
        const inventario = [
            { id: 'nuevoIdBody', name: 'BODY MUSCULOSA CUELLO AMERICANO MODAL', description: 'Color blanco' },
        ];
        expect(resolverEnlaceLook(inventario, { nombre: 'Body Blanco', productId: 'viejoId', buscar: ['body', 'blanco'] }))
            .toBe('/product/nuevoIdBody');
        expect(resolverEnlaceLook(inventario, { nombre: 'Inexistente', buscar: ['zzzinexistente'] }))
            .toBe('/shop');
        expect(resolverEnlaceLook(inventario, null)).toBe('/shop');
    });
});

describe('armarSlidesDesfileMovil', () => {
    it('genera 14 diapositivas livianas con foto, ambiente y enlace directo a cada prenda', () => {
        const slidesMovil = armarSlidesDesfileMovil();
        expect(slidesMovil).toHaveLength(14);
        for (const s of slidesMovil) {
            expect(s.esLookDesfile).toBe(true);
            expect(s.telefono).toMatch(/^\/desfile\/.+\.webp$/);
            expect(s.escritorio).toBe(s.telefono);
            expect(['pasarela', 'lounge']).toContain(s.ambiente);
            expect(resolverEnlaceLook([], s)).toBe(`/product/${s.productId}`);
        }
    });
});
