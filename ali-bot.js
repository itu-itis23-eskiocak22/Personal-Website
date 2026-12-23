(() => {
    const DEPLOYED_API = 'https://ali-bot.alidavut-esk1.workers.dev';

    const isLocal = ['localhost', '127.0.0.1'].includes(location.hostname);
    const API = isLocal ? 'http://localhost:8787' : DEPLOYED_API;
    const MAX_HISTORY = 9;
    const TEXT = {
        en: {
            open: 'Chat with Ali Bot',
            close: 'Close chat',
            notice: "I'm the AI version of Ali and I can make mistakes. Please don't share personal information.",
            hello: "Hi! I'm Ali Bot. Ask me about my work, projects or travels.",
            placeholder: 'Type a message...',
            send: 'Send',
            typing: 'Ali Bot is typing',
            suggestions: ['What are you working on?', 'What did you do at Siemens?', 'What music do you like?'],
            slow_down: 'That was a bit fast! Try again in a minute.',
            daily_limit: "That's all the messages for today. You can reach the real Ali in the Contact section.",
            error: "I can't answer right now. Try again later, or reach the real Ali in the Contact section."
        },
        tr: {
            open: 'Ali Bot ile sohbet et',
            close: 'Sohbeti kapat',
            notice: "Ben Ali'nin yapay zekâ versiyonuyum, hata yapabilirim. Lütfen kişisel bilgi paylaşma.",
            hello: 'Selam! Ben Ali Bot. İşlerimi, projelerimi veya gezilerimi sorabilirsin.',
            placeholder: 'Mesaj yaz...',
            send: 'Gönder',
            typing: 'Ali Bot yazıyor',
            suggestions: ['Şu an ne üzerinde çalışıyorsun?', "Siemens'te ne yaptın?", 'Ne tür müzik seversin?'],
            slow_down: 'Biraz hızlı gittik! Bir dakika sonra tekrar dene.',
            daily_limit: "Bugünlük mesaj hakkın doldu. Gerçek Ali'ye İletişim bölümünden ulaşabilirsin.",
            error: "Şu an cevap veremiyorum. Sonra tekrar dene ya da gerçek Ali'ye İletişim bölümünden ulaş."
        }
    };

    let lang = 'en';
    let busy = false;
    const history = [];

    const root = document.createElement('div');
    root.className = 'ali-bot';
    root.innerHTML = `
        <section class="ali-bot-panel" id="ali-bot-panel" role="dialog" aria-label="Ali Bot" hidden>
            <header class="ali-bot-header">
                <img src="favicon.jpg" alt="">
                <strong>Ali Bot</strong><span class="ali-bot-badge">AI</span>
                <button type="button" class="ali-bot-close"><i class="fas fa-times" aria-hidden="true"></i></button>
            </header>
            <p class="ali-bot-notice"></p>
            <div class="ali-bot-log" role="log" aria-live="polite">
                <p class="ali-bot-msg bot ali-bot-hello"></p>
                <div class="ali-bot-suggestions"></div>
            </div>
            <form class="ali-bot-form">
                <input type="text" maxlength="500" autocomplete="off" required>
                <button type="submit"><i class="fas fa-paper-plane" aria-hidden="true"></i></button>
            </form>
        </section>
        <button type="button" class="ali-bot-toggle" aria-expanded="false" aria-controls="ali-bot-panel">
            <i class="fas fa-comment-dots" aria-hidden="true"></i><span>Ali Bot</span>
        </button>`;
    document.body.appendChild(root);

    const $ = (selector) => root.querySelector(selector);
    const panel = $('.ali-bot-panel');
    const toggle = $('.ali-bot-toggle');
    const log = $('.ali-bot-log');
    const input = $('input');
    const sendBtn = $('.ali-bot-form button');
    const suggestions = $('.ali-bot-suggestions');

    function setLanguage(next) {
        lang = TEXT[next] ? next : 'en';
        const t = TEXT[lang];
        toggle.setAttribute('aria-label', t.open);
        $('.ali-bot-close').setAttribute('aria-label', t.close);
        $('.ali-bot-notice').textContent = t.notice;
        $('.ali-bot-hello').textContent = t.hello;
        input.placeholder = t.placeholder;
        input.setAttribute('aria-label', t.placeholder);
        sendBtn.setAttribute('aria-label', t.send);
        suggestions.replaceChildren(...t.suggestions.map((text) => {
            const button = document.createElement('button');
            button.type = 'button';
            button.textContent = text;
            button.addEventListener('click', () => send(text));
            return button;
        }));
    }

    function setOpen(open) {
        panel.hidden = !open;
        toggle.hidden = open;
        toggle.setAttribute('aria-expanded', String(open));
        (open ? input : toggle).focus();
    }

    function addMessage(kind, text) {
        const p = document.createElement('p');
        p.className = `ali-bot-msg ${kind}`;
        p.textContent = text; // innerHTML kullanma: cevap modelden geliyor
        log.appendChild(p);
        log.scrollTop = log.scrollHeight;
        return p;
    }

    async function send(text) {
        text = text.trim();
        if (!text || busy) return;
        busy = true;
        sendBtn.disabled = true;
        input.value = '';
        suggestions.hidden = true;
        addMessage('user', text);
        const typing = addMessage('bot typing', `${TEXT[lang].typing}...`);

        const messages = [...history, { role: 'user', content: text }].slice(-MAX_HISTORY);
        let error = 'error';
        let reply = '';
        try {
            const res = await fetch(API, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ messages }),
                signal: AbortSignal.timeout(45000)
            });
            const data = await res.json();
            if (res.ok) reply = data.reply;
            else if (data.error === 'slow_down' || data.error === 'daily_limit') error = data.error;
        } catch (err) {
            console.error('Ali Bot:', err);
        }

        typing.remove();
        if (reply) {
            history.push({ role: 'user', content: text }, { role: 'assistant', content: reply });
            addMessage('bot', reply);
        } else {
            addMessage('bot error', TEXT[lang][error]);
        }
        busy = false;
        sendBtn.disabled = false;
        if (!panel.hidden) input.focus();
    }

    toggle.addEventListener('click', () => setOpen(true));
    $('.ali-bot-close').addEventListener('click', () => setOpen(false));
    panel.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') setOpen(false);
    });
    $('.ali-bot-form').addEventListener('submit', (e) => {
        e.preventDefault();
        send(input.value);
    });
    document.addEventListener('site:language', (e) => setLanguage(e.detail));

    setLanguage(lang);
})();
