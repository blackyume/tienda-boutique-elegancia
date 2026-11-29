import { describe, it, expect } from 'vitest';
import { armarSlides, rota, PORTADAS_PROPIAS, DESFILE, TAGLINES_PORTADA, TAGLINE_LEGADO, elegirTaglinePortada } from '../src/utils/portadas';
import { crearAudioDesfile } from '../src/utils/audioDesfile';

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
    it('incluye escena vacía y las 14 prendas con sus cuatro recursos y calzado', () => {
        expect(DESFILE.escenaVacia).toBe('/desfile/escena-vacia.webp');
        expect(DESFILE.modelos).toHaveLength(14);
        for (const m of DESFILE.modelos) {
            expect(m.nombre).toBeTruthy();
            expect(['tacos', 'botas', 'zapatillas', 'sandalias']).toContain(m.calzado);
            expect(m.foto).toMatch(/^\/(desfile\/|portada-)/);
            expect(m.pose).toMatch(/^\/desfile\/.+\.mp4$/);
            expect(m.entra).toMatch(/^\/desfile\/.+\.mp4$/);
            expect(m.sale).toMatch(/^\/desfile\/.+\.mp4$/);
        }
    });

    it('el sintetizador de audio arranca apagado y no falla sin AudioContext', () => {
        const audio = crearAudioDesfile();
        expect(audio.estaActivo()).toBe(false);
        expect(() => audio.sincronizarTramo('sale', 'tacos')).not.toThrow();
        expect(() => audio.desactivar()).not.toThrow();
        expect(() => audio.destruir()).not.toThrow();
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
