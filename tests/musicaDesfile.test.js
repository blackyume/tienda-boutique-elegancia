import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import {
    activarMusicaDesfile,
    actualizarMusicaDesfile,
    desactivarMusicaDesfile,
    reiniciarMotorMusica,
} from '../src/utils/musicaDesfile';

const crearMockAudio = ({ volumenFijo = false } = {}) => {
    const instancias = [];
    function MockAudio(src) {
        let vol = 1;
        const inst = {
            src,
            loop: false,
            preload: '',
            playsInline: false,
            paused: true,
            play: vi.fn(() => {
                inst.paused = false;
                return Promise.resolve();
            }),
            pause: vi.fn(() => {
                inst.paused = true;
            }),
            get volume() {
                return volumenFijo ? 1 : vol;
            },
            set volume(v) {
                if (!volumenFijo) vol = v;
            },
        };
        instancias.push(inst);
        return inst;
    }
    return { MockAudio, instancias };
};

describe('musicaDesfile', () => {
    const origWindow = globalThis.window;

    beforeEach(() => {
        reiniciarMotorMusica();
    });

    afterEach(() => {
        reiniciarMotorMusica();
        globalThis.window = origWindow;
        vi.restoreAllMocks();
    });

    it('en PC/Android (con control de volumen) activa, mezcla y pausa correctamente', () => {
        const { MockAudio, instancias } = crearMockAudio({ volumenFijo: false });
        // Sin requestAnimationFrame aplica objetivos de forma inmediata para test determinista
        globalThis.window = { Audio: MockAudio };

        activarMusicaDesfile('lounge', 'pose');
        const pasarela = instancias.find((a) => a.src.includes('pasarela.mp3'));
        const lounge = instancias.find((a) => a.src.includes('lounge.mp3'));

        expect(lounge.play).toHaveBeenCalledTimes(1);
        expect(lounge.volume).toBeCloseTo(0.5, 2);
        expect(pasarela.paused).toBe(true);
        expect(lounge.playsInline).toBe(true);
        expect(lounge.preload).toBe('none');

        actualizarMusicaDesfile('pasarela', 'sale');
        expect(pasarela.play).toHaveBeenCalledTimes(1);
        expect(pasarela.volume).toBeCloseTo(0.36, 2);
        expect(lounge.pause).toHaveBeenCalled();

        desactivarMusicaDesfile();
        expect(pasarela.paused).toBe(true);
        expect(lounge.paused).toBe(true);
    });

    it('en Safari iOS (sin control de volumen) cambia pista sin encimarlas y pausa de inmediato', () => {
        const { MockAudio, instancias } = crearMockAudio({ volumenFijo: true });
        // Incluso con rAF presente, en iOS no debe dejar las dos pistas sonando juntas
        const rafSpy = vi.fn(() => 1);
        globalThis.window = { Audio: MockAudio, requestAnimationFrame: rafSpy, cancelAnimationFrame: vi.fn() };

        activarMusicaDesfile('lounge', 'pose');
        const pasarela = instancias.find((a) => a.src.includes('pasarela.mp3'));
        const lounge = instancias.find((a) => a.src.includes('lounge.mp3'));

        expect(lounge.paused).toBe(false);
        expect(pasarela.paused).toBe(true);
        expect(rafSpy).not.toHaveBeenCalled();

        actualizarMusicaDesfile('pasarela', 'pose');
        expect(lounge.paused).toBe(true);
        expect(pasarela.paused).toBe(false);

        desactivarMusicaDesfile();
        expect(pasarela.paused).toBe(true);
        expect(lounge.paused).toBe(true);
    });
});
