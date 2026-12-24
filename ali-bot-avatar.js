/* Ali Bot'un çizgi avatarı ve sesi. Ses, Azure Speech'in hazır yapay sesidir (Ali'nin sesi değil). */
window.AliBotAvatar = (() => {
    const SVG = `
        <svg class="ali-avatar" viewBox="30 4 340 289" data-mouth="rest" aria-hidden="true" focusable="false">
            <defs>
                <linearGradient id="ali-skin" x1="0" x2="1"><stop offset="0" stop-color="#f3c6a8"/><stop offset=".6" stop-color="#efbd9d"/><stop offset="1" stop-color="#dda281"/></linearGradient>
                <linearGradient id="ali-hair" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a87f55"/><stop offset="1" stop-color="#7d5a3b"/></linearGradient>
                <linearGradient id="ali-beard" x1="0" y1="165" x2="0" y2="262" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#9a6040" stop-opacity="0"/><stop offset=".45" stop-color="#92583a" stop-opacity=".14"/><stop offset="1" stop-color="#84492c" stop-opacity=".42"/></linearGradient>
                <radialGradient id="ali-iris"><stop offset=".3" stop-color="#a3c2a6"/><stop offset=".75" stop-color="#6f9a88"/><stop offset="1" stop-color="#3f5f58"/></radialGradient>
                <clipPath id="ali-eyes"><path d="M151 148C158 139 174 138 185 149 176 154 160 154 151 148zM249 148C242 139 226 138 215 149 224 154 240 154 249 148z"/></clipPath>
            </defs>
            <path fill="#15171d" d="M36 340c2-46 34-62 84-72l34-10h92l34 10c50 10 82 26 84 72z"/>
            <path fill="#e2aa89" d="M155 215h90v46c-8 24-82 24-90 0z"/>
            <path fill="#b97c5c" opacity=".6" d="M155 226c22 34 68 34 90 0v14c-20 34-70 34-90 0z"/>
            <path fill="none" stroke="#2b2e37" stroke-width="5" d="M152 259c8 27 88 27 96 0"/>
            <g class="ali-avatar-head">
                <path fill="#e4ab8b" d="M130 138c-12-8-18 4-15 20 2 14 9 24 18 21zM270 138c12-8 18 4 15 20-2 14-9 24-18 21z"/>
                <path fill="none" stroke="#c07f62" stroke-width="2.5" stroke-linecap="round" d="M121 150c5 3 6 11 5 17M279 150c-5 3-6 11-5 17"/>
                <path fill="url(#ali-skin)" d="M127 104c-1 28 0 58 3 84 3 27 13 47 33 63 18 14 56 14 74 0 20-16 30-36 33-63 3-26 4-56 3-84-4-38-34-54-73-54s-69 16-73 54z"/>
                <path fill="url(#ali-beard)" d="M128 158c4 28 10 46 25 52 14 0 26-14 47-11 21-3 33 11 47 11 15-6 21-24 25-52 0 10-1 20-2 30-3 27-13 47-33 63-18 14-56 14-74 0-20-16-30-36-33-63-1-10-2-20-2-30z"/>
                <path fill="#efbd9d" opacity=".3" d="M166 208c10-9 58-9 68 0 2 16-14 24-34 24s-36-8-34-24z"/>
                <path fill="#e8957f" opacity=".16" d="M140 172a16 11 0 1 0 32 0 16 11 0 1 0-32 0zM228 172a16 11 0 1 0 32 0 16 11 0 1 0-32 0z"/>
                <path fill="url(#ali-hair)" d="M132 156c-10-10-14-34-11-52-6-5-5-18 1-24-6-10 3-23 14-24-1-11 14-19 25-14 4-11 19-15 28-8 8-9 23-8 30 0 10-7 25-1 28 9 11-3 23 7 23 18 11 5 14 20 9 29 5 18 1 52-11 66l-2-30c0-12-3-21-9-29-7-1-11-6-17-9-6 4-12 1-18-3-6 6-14 5-20 0-6 6-16 6-22 1-6 6-14 5-20 3-7 2-12 6-17 10-6 8-9 18-9 30z"/>
                <g fill="none" stroke-linecap="round">
                    <path stroke="#8d6845" stroke-width="3" d="M123 82c-6-1-9-5-9-10M137 57c-5-3-7-8-5-13M188 35c-2-5 1-9 6-10M246 43c1-6 6-9 11-8M271 63c5-2 9 0 11 4"/>
                    <path stroke="#5f422a" stroke-width="3" opacity=".6" d="M127 98c4-14 14-20 25-17M137 72c10-9 24-6 29 8M158 52c14-5 26 3 27 18 0 5 3 9 7 11M190 44c14-1 23 8 21 21-1 6 2 11 7 13M220 46c12 2 19 12 15 23-2 6 1 11 6 13M245 57c10 5 14 16 9 26M264 76c6 8 8 18 6 28M129 116c0-6 2-11 5-15"/>
                    <path stroke="#cda577" stroke-width="3" opacity=".7" d="M132 86c5-8 12-11 20-9M146 62c11-5 22 1 25 13M172 44c12-1 21 7 22 19M205 40c11 1 19 9 18 20M233 48c10 4 14 13 11 23M256 66c7 6 10 14 8 23M182 72c3 5 6 7 9 8"/>
                </g>
                <path fill="#5f4029" d="M141 135c5-8 17-12 28-11 8 1 15 3 19 6l-1 8c-8-4-16-5-24-5-8 0-15 1-22 2zM259 135c-5-8-17-12-28-11-8 1-15 3-19 6l1 8c8-4 16-5 24-5 8 0 15 1 22 2z"/>
                <g class="ali-avatar-eyes">
                    <g clip-path="url(#ali-eyes)">
                        <path fill="#fbf7f2" d="M145 130h110v28H145z"/>
                        <g class="ali-avatar-pupils"><g fill="url(#ali-iris)"><circle cx="168" cy="146" r="8.4"/><circle cx="232" cy="146" r="8.4"/></g><g fill="#1d2423"><circle cx="168" cy="146" r="3.5"/><circle cx="232" cy="146" r="3.5"/></g><g fill="#fff"><circle cx="171" cy="143.5" r="1.7"/><circle cx="235" cy="143.5" r="1.7"/></g></g>
                    </g>
                    <path fill="none" stroke="#4a2f20" stroke-width="3.2" stroke-linecap="round" d="M150 149c8-10 24-12 35 0M250 149c-8-10-24-12-35 0"/>
                    <path fill="none" stroke="#b9785a" stroke-width="1.8" stroke-linecap="round" d="M151 142c9-6 23-6 32 1M249 142c-9-6-23-6-32 1M156 157c7 3 16 3 23-1M244 157c-7 3-16 3-23-1"/>
                </g>
                <path fill="#cf8f6f" opacity=".5" d="M206 138c1 18 5 30 13 41 3 7-3 11-11 10l-8 2c4-14 5-33 6-53z"/>
                <path fill="#fbdcc6" opacity=".7" d="M197 140c-1 14-2 28-4 40 3 4 9 4 11 0-1-12-2-26-3-40z"/>
                <path fill="none" stroke="#a9684c" stroke-width="2.6" stroke-linecap="round" d="M183 180c-5 4-3 10 4 10 5-1 8 3 13 3s8-4 13-3c7 0 9-6 4-10"/>
                <g class="ali-avatar-mouth">
                    <g data-shape="rest"><path fill="#c26d66" d="M172 210c11-5 21-8 28-4 7-4 17-1 28 4-10 5-46 5-56 0z"/><path fill="#dc8f86" d="M175 211c12 4 38 4 50 0-8 14-42 14-50 0z"/><path fill="none" stroke="#7d3a34" stroke-width="2.2" stroke-linecap="round" d="M168 206c9 8 53 8 64 0"/></g>
                    <g data-shape="closed"><path fill="#c26d66" d="M176 211c9-5 18-7 24-4 6-3 15-1 24 4z"/><path fill="#dc8f86" d="M177 211h46c-8 11-38 11-46 0z"/><path fill="none" stroke="#7d3a34" stroke-width="2.2" stroke-linecap="round" d="M174 211h52"/></g>
                    <g data-shape="small"><path fill="#c9766e" d="M175 211c9-6 18-8 25-5 7-3 16-1 25 5-8 14-42 14-50 0z"/><path fill="#54191c" d="M180 211c12-3 28-3 40 0-8 6-32 6-40 0z"/></g>
                    <g data-shape="wide"><path fill="#c9766e" d="M168 208c12-5 24-7 32-4 8-3 20-1 32 4-6 22-58 22-64 0z"/><path fill="#54191c" d="M174 209c16-3 36-3 52 0-6 14-46 14-52 0z"/><path fill="#fff" d="M176 209c16-3 32-3 48 0l-3 5c-14 2-28 2-42 0z"/></g>
                    <g data-shape="open"><path fill="#c9766e" d="M172 210c10-8 21-10 28-6 7-4 18-2 28 6 0 30-56 30-56 0z"/><path fill="#54191c" d="M178 210c14-4 30-4 44 0-2 21-42 21-44 0z"/><path fill="#fff" d="M179 210c14-4 28-4 42 0l-2 5c-13 2-25 2-38 0z"/><path fill="#d0655f" d="M185 222c8-6 22-6 30 0-7 5-23 5-30 0z"/></g>
                    <g data-shape="round"><ellipse fill="#c9766e" cx="200" cy="213" rx="16" ry="14.5"/><ellipse fill="#54191c" cx="200" cy="213" rx="9.5" ry="9"/></g>
                </g>
            </g>
        </svg>`;

    const FRAME = 0.05; // saniye
    // iOS, yalnızca bir dokunuş sırasında çalınmış ses öğesinin sonradan çalmasına izin verir
    const SILENCE = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=';

    function mouthFor(char) {
        if (/[aeâ]/.test(char)) return 'open';
        if (/[oöuüwq]/.test(char)) return 'round';
        if (/[ıiîy]/.test(char)) return 'wide';
        if (/[mbpfv]/.test(char)) return 'closed';
        return /\p{L}|\d/u.test(char) ? 'small' : 'closed';
    }

    /** Her kare için sesin o ana kadarki konuşma oranını verir; sessiz karelerde null. */
    async function speechProgress(bytes) {
        const Context = window.OfflineAudioContext ?? window.webkitOfflineAudioContext;
        const audio = await new Context(1, 1, 44100).decodeAudioData(bytes);
        const data = audio.getChannelData(0);
        const size = Math.round(audio.sampleRate * FRAME);
        const levels = [];
        for (let i = 0; i < data.length; i += size) {
            let sum = 0;
            const end = Math.min(i + size, data.length);
            for (let j = i; j < end; j++) sum += data[j] * data[j];
            levels.push(Math.sqrt(sum / (end - i)));
        }
        const threshold = Math.max(...levels) * 0.08;
        const total = levels.filter((l) => l > threshold).length || 1;
        let spoken = 0;
        return levels.map((l) => (l > threshold ? spoken++ / total : null));
    }

    function create(container) {
        container.innerHTML = SVG;
        const svg = container.firstElementChild;
        const still = matchMedia('(prefers-reduced-motion: reduce)');
        const audio = new Audio();
        let run = 0;
        let frame;
        let url;

        function stop() {
            run++;
            cancelAnimationFrame(frame);
            audio.pause();
            if (url) URL.revokeObjectURL(url);
            url = undefined;
            svg.dataset.mouth = 'rest';
            container.classList.remove('speaking');
        }

        /** Bir tıklamanın içinde çağrılmalı. */
        function unlock() {
            audio.src = SILENCE;
            audio.play().catch(() => {});
        }

        /** load() mp3 baytlarını getirir. Ses çalamazsa false döner. */
        async function speak(text, load) {
            stop();
            const current = run;
            try {
                const bytes = await load();
                if (current !== run) return true; // bu arada durduruldu
                url = URL.createObjectURL(new Blob([bytes], { type: 'audio/mpeg' }));
                const progress = await speechProgress(bytes).catch(() => []);
                if (current !== run) return true;
                audio.src = url;
                await audio.play();
                if (current !== run) return true;
                container.classList.add('speaking');
                const letters = text.toLocaleLowerCase('tr').match(/[\p{L}\d]/gu) ?? [];
                const draw = () => {
                    const at = progress[Math.floor(audio.currentTime / FRAME)];
                    svg.dataset.mouth = at == null ? 'closed' : mouthFor(letters[Math.floor(at * letters.length)] ?? '');
                    frame = requestAnimationFrame(draw);
                };
                if (!still.matches) draw();
                return true;
            } catch (err) {
                if (current !== run) return true;
                console.error('Ali Bot ses:', err);
                stop();
                return false;
            }
        }

        audio.addEventListener('ended', () => {
            if (url && audio.src === url) stop();
        });
        addEventListener('pagehide', stop);
        return { speak, stop, unlock, setThinking: (on) => container.classList.toggle('thinking', on) };
    }

    return { create };
})();
