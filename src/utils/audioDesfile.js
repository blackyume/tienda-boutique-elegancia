// Sintetizador ligero por Web Audio API para el desfile de portada:
// música ambiental de atelier, apertura/cierre de puertas art déco y pasos
// sincronizados según el calzado de cada modelo. Arranca siempre apagado y no
// descarga ningún archivo externo al entrar a la tienda.

const ACORDES_SALON = [
    [261.63, 329.63, 392.0, 493.88, 587.33], // Cmaj9
    [220.0, 261.63, 329.63, 392.0, 493.88],  // Am9
    [174.61, 220.0, 261.63, 329.63, 392.0],  // Fmaj9
    [196.0, 246.94, 293.66, 329.63, 440.0],  // G6/9
];

const crearBufferRuido = (ctx, segundos = 1.4) => {
    const largo = Math.floor(ctx.sampleRate * segundos);
    const buf = ctx.createBuffer(1, largo, ctx.sampleRate);
    const data = buf.getChannelData(0);
    let ultimo = 0;
    for (let i = 0; i < largo; i++) {
        const blanco = Math.random() * 2 - 1;
        // Ruido suavizado (tinte cálido) para puertas y suelas
        ultimo = (ultimo + 0.04 * blanco) / 1.04;
        data[i] = blanco * 0.45 + ultimo * 1.4;
    }
    return buf;
};

const crearReverbSalon = (ctx) => {
    const largo = Math.floor(ctx.sampleRate * 1.25);
    const buf = ctx.createBuffer(2, largo, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
        const canal = buf.getChannelData(ch);
        for (let i = 0; i < largo; i++) {
            const decaimiento = Math.pow(1 - i / largo, 2.8);
            canal[i] = (Math.random() * 2 - 1) * decaimiento * 0.55;
        }
    }
    const conv = ctx.createConvolver();
    conv.buffer = buf;
    return conv;
};

export const crearAudioDesfile = () => {
    let ctx = null;
    let master = null;
    let busMusica = null;
    let busEfectos = null;
    let busReverb = null;
    let bufferRuido = null;
    let activo = false;
    let timerMusica = null;
    let indiceAcorde = 0;
    let timersTramo = [];

    const limpiarTramo = () => {
        for (const id of timersTramo) clearTimeout(id);
        timersTramo = [];
    };

    const asegurarContexto = () => {
        if (ctx) return true;
        const AudioCtx = typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext);
        if (!AudioCtx) return false;
        ctx = new AudioCtx();
        master = ctx.createGain();
        master.gain.value = 0;
        master.connect(ctx.destination);

        busMusica = ctx.createGain();
        busMusica.gain.value = 0.06;
        busMusica.connect(master);

        busEfectos = ctx.createGain();
        busEfectos.gain.value = 0.45;
        busEfectos.connect(master);

        busReverb = ctx.createGain();
        busReverb.gain.value = 0.24;
        const reverb = crearReverbSalon(ctx);
        reverb.connect(busReverb);
        busReverb.connect(master);

        bufferRuido = crearBufferRuido(ctx, 1.5);
        // Guardamos el nodo convolver accesible en busReverb.__conv
        busReverb.__conv = reverb;
        return true;
    };

    const tocarAcorde = () => {
        if (!activo || !ctx || !busMusica) return;
        const notas = ACORDES_SALON[indiceAcorde % ACORDES_SALON.length];
        indiceAcorde += 1;
        const ahora = ctx.currentTime;

        notas.forEach((freq, i) => {
            const osc = ctx.createOscillator();
            const filtro = ctx.createBiquadFilter();
            const env = ctx.createGain();

            osc.type = i === 0 ? 'sine' : 'triangle';
            osc.frequency.setValueAtTime(freq, ahora);

            filtro.type = 'lowpass';
            filtro.frequency.setValueAtTime(880, ahora);

            const inicio = ahora + i * 0.055;
            const nivel = i === 0 ? 0.28 : 0.14;
            env.gain.setValueAtTime(0.0001, inicio);
            env.gain.linearRampToValueAtTime(nivel, inicio + 0.45);
            env.gain.exponentialRampToValueAtTime(0.0008, inicio + 3.2);

            osc.connect(filtro);
            filtro.connect(env);
            env.connect(busMusica);
            if (busReverb?.__conv) env.connect(busReverb.__conv);

            osc.start(inicio);
            osc.stop(inicio + 3.3);
        });
    };

    const iniciarMusica = () => {
        if (timerMusica) return;
        tocarAcorde();
        timerMusica = setInterval(tocarAcorde, 3200);
    };

    const detenerMusica = () => {
        if (timerMusica) {
            clearInterval(timerMusica);
            timerMusica = null;
        }
    };

    const sonarPuertaAbrir = () => {
        if (!activo || !ctx || !bufferRuido) return;
        const ahora = ctx.currentTime;

        // Deslizamiento suave de las hojas sobre rieles de bronce
        const src = ctx.createBufferSource();
        src.buffer = bufferRuido;
        const filtro = ctx.createBiquadFilter();
        filtro.type = 'bandpass';
        filtro.Q.value = 1.8;
        filtro.frequency.setValueAtTime(110, ahora);
        filtro.frequency.exponentialRampToValueAtTime(250, ahora + 1.15);

        const env = ctx.createGain();
        env.gain.setValueAtTime(0.0001, ahora);
        env.gain.linearRampToValueAtTime(0.16, ahora + 0.35);
        env.gain.exponentialRampToValueAtTime(0.001, ahora + 1.25);

        src.connect(filtro);
        filtro.connect(env);
        env.connect(busEfectos);
        if (busReverb?.__conv) env.connect(busReverb.__conv);
        src.start(ahora);
        src.stop(ahora + 1.3);

        // Chispazo metálico muy sutil al destrabar el marco dorado
        const ping = ctx.createOscillator();
        const envPing = ctx.createGain();
        ping.type = 'sine';
        ping.frequency.setValueAtTime(520, ahora);
        ping.frequency.exponentialRampToValueAtTime(760, ahora + 0.14);
        envPing.gain.setValueAtTime(0.0001, ahora);
        envPing.gain.linearRampToValueAtTime(0.015, ahora + 0.03);
        envPing.gain.exponentialRampToValueAtTime(0.0001, ahora + 0.25);
        ping.connect(envPing);
        envPing.connect(busEfectos);
        ping.start(ahora);
        ping.stop(ahora + 0.28);
    };

    const sonarPuertaCerrar = () => {
        if (!activo || !ctx || !bufferRuido) return;
        const ahora = ctx.currentTime;

        // Arrastre previo al cierre
        const src = ctx.createBufferSource();
        src.buffer = bufferRuido;
        const fArr = ctx.createBiquadFilter();
        fArr.type = 'bandpass';
        fArr.Q.value = 1.6;
        fArr.frequency.setValueAtTime(220, ahora);
        fArr.frequency.exponentialRampToValueAtTime(95, ahora + 0.55);
        const envArr = ctx.createGain();
        envArr.gain.setValueAtTime(0.0001, ahora);
        envArr.gain.linearRampToValueAtTime(0.11, ahora + 0.25);
        envArr.gain.exponentialRampToValueAtTime(0.001, ahora + 0.6);
        src.connect(fArr);
        fArr.connect(envArr);
        envArr.connect(busEfectos);
        src.start(ahora);
        src.stop(ahora + 0.62);

        // Golpe grave y acolchado cuando se juntan ambas puertas
        const golpe = ctx.createOscillator();
        const envGolpe = ctx.createGain();
        const tGolpe = ahora + 0.52;
        golpe.type = 'sine';
        golpe.frequency.setValueAtTime(88, tGolpe);
        golpe.frequency.exponentialRampToValueAtTime(36, tGolpe + 0.22);
        envGolpe.gain.setValueAtTime(0.0001, tGolpe);
        envGolpe.gain.linearRampToValueAtTime(0.18, tGolpe + 0.015);
        envGolpe.gain.exponentialRampToValueAtTime(0.0005, tGolpe + 0.26);
        golpe.connect(envGolpe);
        envGolpe.connect(busEfectos);
        if (busReverb?.__conv) envGolpe.connect(busReverb.__conv);
        golpe.start(tGolpe);
        golpe.stop(tGolpe + 0.28);
    };

    const sonarPaso = (calzado = 'tacos', intensidad = 1) => {
        if (!activo || !ctx || !bufferRuido) return;
        const ahora = ctx.currentTime;
        const vol = Math.max(0.25, Math.min(1.15, intensidad));

        const src = ctx.createBufferSource();
        src.buffer = bufferRuido;
        const filtro = ctx.createBiquadFilter();
        const env = ctx.createGain();

        if (calzado === 'tacos') {
            filtro.type = 'bandpass';
            filtro.frequency.setValueAtTime(2350 + Math.random() * 220, ahora);
            filtro.Q.value = 3.2;
            env.gain.setValueAtTime(0.0001, ahora);
            env.gain.linearRampToValueAtTime(0.18 * vol, ahora + 0.004);
            env.gain.exponentialRampToValueAtTime(0.0008, ahora + 0.055);
            src.connect(filtro);
            filtro.connect(env);
            env.connect(busEfectos);
            if (busReverb?.__conv) env.connect(busReverb.__conv);
            src.start(ahora);
            src.stop(ahora + 0.07);

            // Cuerpo breve del taco sobre el mármol
            const cuerpo = ctx.createOscillator();
            const envC = ctx.createGain();
            cuerpo.type = 'triangle';
            cuerpo.frequency.setValueAtTime(210, ahora);
            cuerpo.frequency.exponentialRampToValueAtTime(90, ahora + 0.03);
            envC.gain.setValueAtTime(0.08 * vol, ahora);
            envC.gain.exponentialRampToValueAtTime(0.0005, ahora + 0.035);
            cuerpo.connect(envC);
            envC.connect(busEfectos);
            cuerpo.start(ahora);
            cuerpo.stop(ahora + 0.04);
            return;
        }

        if (calzado === 'botas') {
            filtro.type = 'bandpass';
            filtro.frequency.setValueAtTime(980 + Math.random() * 120, ahora);
            filtro.Q.value = 1.9;
            env.gain.setValueAtTime(0.0001, ahora);
            env.gain.linearRampToValueAtTime(0.15 * vol, ahora + 0.007);
            env.gain.exponentialRampToValueAtTime(0.0008, ahora + 0.07);
            src.connect(filtro);
            filtro.connect(env);
            env.connect(busEfectos);
            if (busReverb?.__conv) env.connect(busReverb.__conv);
            src.start(ahora);
            src.stop(ahora + 0.08);

            const cuerpo = ctx.createOscillator();
            const envC = ctx.createGain();
            cuerpo.type = 'sine';
            cuerpo.frequency.setValueAtTime(145, ahora);
            cuerpo.frequency.exponentialRampToValueAtTime(62, ahora + 0.05);
            envC.gain.setValueAtTime(0.11 * vol, ahora);
            envC.gain.exponentialRampToValueAtTime(0.0005, ahora + 0.055);
            cuerpo.connect(envC);
            envC.connect(busEfectos);
            cuerpo.start(ahora);
            cuerpo.stop(ahora + 0.06);
            return;
        }

        if (calzado === 'zapatillas') {
            filtro.type = 'lowpass';
            filtro.frequency.setValueAtTime(420 + Math.random() * 70, ahora);
            env.gain.setValueAtTime(0.0001, ahora);
            env.gain.linearRampToValueAtTime(0.075 * vol, ahora + 0.012);
            env.gain.exponentialRampToValueAtTime(0.0008, ahora + 0.08);
            src.connect(filtro);
            filtro.connect(env);
            env.connect(busEfectos);
            src.start(ahora);
            src.stop(ahora + 0.09);
            return;
        }

        // Sandalias: pisada liviana y seca
        filtro.type = 'bandpass';
        filtro.frequency.setValueAtTime(1600 + Math.random() * 180, ahora);
        filtro.Q.value = 2.4;
        env.gain.setValueAtTime(0.0001, ahora);
        env.gain.linearRampToValueAtTime(0.11 * vol, ahora + 0.006);
        env.gain.exponentialRampToValueAtTime(0.0008, ahora + 0.045);
        src.connect(filtro);
        filtro.connect(env);
        env.connect(busEfectos);
        if (busReverb?.__conv) env.connect(busReverb.__conv);
        src.start(ahora);
        src.stop(ahora + 0.06);
    };

    const programar = (ms, fn) => {
        const id = setTimeout(fn, ms);
        timersTramo.push(id);
    };

    const sincronizarTramo = (fase, calzado = 'tacos') => {
        limpiarTramo();
        if (!activo || !ctx) return;

        if (fase === 'sale') {
            programar(650, sonarPuertaAbrir);
            // Camina hacia adelante: los pasos ganan presencia al acercarse
            const pasos = [1900, 2500, 3100, 3700, 4300, 4900];
            pasos.forEach((ms, i) => {
                programar(ms, () => sonarPaso(calzado, 0.55 + i * 0.1));
            });
            programar(5450, sonarPuertaCerrar);
        } else if (fase === 'entra') {
            programar(650, sonarPuertaAbrir);
            // Camina hacia adentro: los pasos se alejan suavemente
            const pasos = [2000, 2600, 3200, 3800, 4400, 5050];
            pasos.forEach((ms, i) => {
                programar(ms, () => sonarPaso(calzado, Math.max(0.35, 1.0 - i * 0.12)));
            });
            programar(5900, sonarPuertaCerrar);
        }
    };

    const activar = (fase, calzado) => {
        if (!asegurarContexto()) return false;
        if (ctx.state === 'suspended') {
            ctx.resume?.().catch(() => {});
        }
        activo = true;
        const ahora = ctx.currentTime;
        master.gain.cancelScheduledValues(ahora);
        master.gain.setValueAtTime(master.gain.value, ahora);
        master.gain.linearRampToValueAtTime(1, ahora + 0.6);
        iniciarMusica();
        if (fase) sincronizarTramo(fase, calzado);
        return true;
    };

    const desactivar = () => {
        activo = false;
        limpiarTramo();
        detenerMusica();
        if (ctx && master) {
            const ahora = ctx.currentTime;
            master.gain.cancelScheduledValues(ahora);
            master.gain.setValueAtTime(master.gain.value, ahora);
            master.gain.linearRampToValueAtTime(0, ahora + 0.35);
        }
    };

    const destruir = () => {
        desactivar();
        if (ctx) {
            ctx.close?.().catch(() => {});
            ctx = null;
        }
    };

    return {
        activar,
        desactivar,
        sincronizarTramo,
        destruir,
        estaActivo: () => activo,
    };
};
